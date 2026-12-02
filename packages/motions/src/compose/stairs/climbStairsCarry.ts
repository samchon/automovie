import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieBodyMeasure,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportCarry } from "../../carrier/internal/HumanSupportCarry";
import { prepareStillStairsCarry } from "./internal/stillStairsCarry";

/*
 * A flight climbed onto a moving prop, carried footprint by footprint: the
 * climb is planned in the world as the prop stood at its start, a foot on a
 * floor print stays where it stands in the world, and a foot on a tread aims at
 * where the tread will be at its touchdown and is carried by the prop from then
 * on, a swing passing from the one carry to the other on a minimum-jerk weight.
 * The root and the heading pass from the floor's stillness to the prop's carry
 * as the weight passes onto it, from the first tread touchdown to the last
 * floor print's lift.
 * Parameter context: The action's context.
 * Parameter plan: The climb planned in the world at the start.
 * Parameter prop: The moving prop the flight belongs to.
 * Returns: The carried plan.
 */
export function prepareClimbStairsCarry(
  context: IClimbStairsCarryContext,
  plan: IAutoMovieMotionHumanActionPlan,
  prop: string,
): IAutoMovieMotionHumanActionPlan {
  const reader: ReturnType<IClimbStairsCarryContext["prop"]> =
    context.prop(prop);
  const duration: number = plan.end;
  const still: IAutoMovieMotionHumanSupportCarry.ICarry =
    prepareStillStairsCarry();
  const carry: ReturnType<typeof HumanSupportCarry.prepareOf> =
    HumanSupportCarry.prepareOf(
      reader.frame(context.offset),
      (t: number): IAutoMovieRigidTransform => reader.frame(t),
    );
  // The prop's carry of a plan-start point to a second, from the later of
  // that second and a touchdown.
  function carried(
    t: number,
    down: number,
  ): IAutoMovieMotionHumanSupportCarry.ICarry {
    return carry(context.offset + Math.max(t, down));
  }
  function prepareBorne(
    part: IAutoMovieMotionHumanContactWindow["part"],
  ): IBorne[] {
    return footPlants(plan.contacts, part).map(
      ({ support, start: from, end: to }: IAutoMovieMotionHumanContactWindow): IBorne => {
        const onProp: boolean =
          support.kind === "prop" && support.subject === prop;
        const down: number = from * duration;
        return {
          start: from,
          end: to,
          onProp,
          carry: onProp
            ? (t: number): IAutoMovieMotionHumanSupportCarry.ICarry =>
                carried(t, down)
            : (): IAutoMovieMotionHumanSupportCarry.ICarry => still,
        };
      },
    );
  }
  const left: IBorne[] = prepareBorne("leftFoot");
  const right: IBorne[] = prepareBorne("rightFoot");
  const leftFoot: FootCarry = prepareFootCarry(left, still, duration);
  const rightFoot: FootCarry = prepareFootCarry(right, still, duration);
  // The weight passes onto the prop from the first tread touchdown to the
  // last floor print's lift.
  const all: IBorne[] = [...left, ...right];
  const first: number = Math.min(
    1,
    ...all.map(({ onProp, start }: IBorne): number => (onProp ? start : 1)),
  );
  const last: number = Math.max(
    first,
    ...all.map(({ onProp, end }: IBorne): number => (onProp ? first : end)),
  );
  const passed: (ratio: number) => number = preparePassed(first, last);
  const turning: (ratio: number) => number = prepareTurning(last);
  const { still: _still, legsStill: _legsStill, ...moving } = plan;
  return {
    ...moving,
    posture: (
      time: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const t: number = Math.max(0, Math.min(duration, time));
      const made: IAutoMovieMotionHumanPosture = plan.posture(
        time,
        channels,
        projection,
      );
      const ratio: number = t / duration;
      const now: IAutoMovieMotionHumanSupportCarry.ICarry = carried(t, 0);
      const moved: IAutoMovieMotionHumanSupportCarry.ICarry =
        HumanSupportCarry.blend(still, now, made.root, passed(ratio));
      // The root moves with the weight onto the prop; the trunk turns with it
      // only once the floor foot has lifted, so a planted floor leg is not
      // twisted under a trunk the disc turns.
      const turned: IAutoMovieMotionHumanSupportCarry.ICarry =
        HumanSupportCarry.blend(still, now, made.root, turning(ratio));
      const anchor: IAutoMovieVector3 = moved.point(made.root);
      const body: IAutoMovieMotionHumanSupportCarry.ICarry = {
        point: (p: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(
            anchor,
            AutoMovieEngineQuaternion.rotateVector(
              turned.turn,
              AutoMovieEngineVector3.subtract(p, made.root),
            ),
          ),
        turn: turned.turn,
        yaw: turned.yaw,
      };
      const { leftArm, rightArm, leftLeg, rightLeg } = made.limbs;
      return {
        ...made,
        root: body.point(made.root),
        yaw: made.yaw + body.yaw,
        limbs: {
          ...(leftArm === undefined
            ? {}
            : { leftArm: carriedGoal(leftArm, body) }),
          ...(rightArm === undefined
            ? {}
            : { rightArm: carriedGoal(rightArm, body) }),
          ...(leftLeg === undefined
            ? {}
            : { leftLeg: carriedGoal(leftLeg, leftFoot(t, leftLeg.point)) }),
          ...(rightLeg === undefined
            ? {}
            : {
                rightLeg: carriedGoal(rightLeg, rightFoot(t, rightLeg.point)),
              }),
        },
      };
    },
  };
}

/*
 * A limb's goal moved by a carry; one attached to a bone rides it already.
 */
function carriedGoal(
  goal: IAutoMovieHumanLimbGoal,
  carry: IAutoMovieMotionHumanSupportCarry.ICarry,
): IAutoMovieHumanLimbGoal {
  if (goal.on !== undefined) return goal;
  const rotation: IAutoMovieQuaternion | undefined = goal.rotation;
  return {
    ...goal,
    point: carry.point(goal.point),
    bend: carry.point(goal.bend),
    ...(rotation === undefined
      ? {}
      : {
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(carry.turn, rotation),
          ),
        }),
  };
}

/*
 * How far the weight has passed onto the prop at a ratio of the climb, from the
 * first tread touchdown to the last floor print's lift.
 */
function preparePassed(
  first: number,
  last: number,
): (ratio: number) => number {
  if (last <= first)
    return (ratio: number): number => (ratio >= first ? 1 : 0);
  const ease: (u: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  const span: number = last - first;
  return (ratio: number): number =>
    ease(Math.max(0, Math.min(1, (ratio - first) / span)));
}

/*
 * How far the trunk turns with the prop at a ratio of the climb, from the last
 * floor print's lift to the end.
 */
function prepareTurning(last: number): (ratio: number) => number {
  const ease: (u: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  const span: number = Math.max(1e-9, 1 - last);
  return (ratio: number): number =>
    ease(Math.max(0, Math.min(1, (ratio - last) / span)));
}

/*
 * The carry of a foot at a second, of a goal's point there.
 */
type FootCarry = (
  t: number,
  anchor: IAutoMovieVector3,
) => IAutoMovieMotionHumanSupportCarry.ICarry;

/*
 * A foot's plant, its ends ratios of the climb, and what carries it.
 */
interface IBorne {
  start: number;
  end: number;
  onProp: boolean;
  carry: (t: number) => IAutoMovieMotionHumanSupportCarry.ICarry;
}

/*
 * A foot's carry: its plants', and between two of them from the one to the
 * other.
 */
function prepareFootCarry(
  plants: readonly IBorne[],
  still: IAutoMovieMotionHumanSupportCarry.ICarry,
  duration: number,
): FootCarry {
  if (plants.length === 0)
    return (): IAutoMovieMotionHumanSupportCarry.ICarry => still;
  const ends: number[] = [];
  for (const { end } of plants)
    ends.push(Math.max(ends.at(-1) ?? -Infinity, end));
  const find: (ratio: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      ends.length,
      (index: number): number => ends[index]!,
    );
  const final: IBorne = plants.at(-1)!;
  const carries: readonly FootStep[] = plants.map(
    (plant: IBorne, index: number): FootStep => {
      const before: IBorne | undefined = plants[index - 1];
      return before === undefined
        ? (t: number): IAutoMovieMotionHumanSupportCarry.ICarry =>
            plant.carry(t)
        : prepareFootSwing(before, plant);
    },
  );
  return (
    t: number,
    anchor: IAutoMovieVector3,
  ): IAutoMovieMotionHumanSupportCarry.ICarry => {
    const ratio: number = t / duration;
    const index: number = find(ratio);
    return index === carries.length
      ? final.carry(t)
      : carries[index]!(t, ratio, anchor);
  };
}

/*
 * The carry of a foot by one of its plants and over the swing that brings it
 * there.
 */
type FootStep = (
  t: number,
  ratio: number,
  anchor: IAutoMovieVector3,
) => IAutoMovieMotionHumanSupportCarry.ICarry;

/*
 * A foot passing from one plant's carry to the next's over its swing.
 */
function prepareFootSwing(before: IBorne, next: IBorne): FootStep {
  const ease: (u: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  const span: number = next.start - before.end;
  return (
    t: number,
    ratio: number,
    anchor: IAutoMovieVector3,
  ): IAutoMovieMotionHumanSupportCarry.ICarry =>
    ratio >= next.start
      ? next.carry(t)
      : HumanSupportCarry.blend(
          before.carry(t),
          next.carry(t),
          anchor,
          ease((ratio - before.end) / span),
        );
}

/*
 * Companions of prepareClimbStairsCarry.
 */

/*
 * What the carry reads of an action's context: its start and its props'
 * frames.
 */
export interface IClimbStairsCarryContext {
  /*
   * The action's film start, seconds.
   */
  offset: number;

  /*
   * A prop's frame reader by subject.
   */
  prop: (subject: string) => Pick<IAutoMovieMotionHumanPropReader, "frame">;
}

/*
 * What `boarded` reads: the entry ankles and the ankle's own height.
 */
export interface IClimbStairsCarryBoarding {
  /*
   * The entry's feet.
   */
  entry: IClimbStairsCarryBoardingEntry;

  /*
   * The body's ankle height.
   */
  body: IClimbStairsCarryBoardingBody;
}

/** The `entry` of `IBoarding`. */
export interface IClimbStairsCarryBoardingEntry {
  /*
   * Each foot's ankle.
   */
  feet: Record<
    AutoMovieHumanSide,
    Pick<IAutoMovieMotionHumanEntryState.IFoot, "ankle">
  >;
}

/** The `body` of `IBoarding`. */
export interface IClimbStairsCarryBoardingBody {
  measure: Pick<IAutoMovieBodyMeasure, "ankleHeight">;
}

/*
 * How far above the world floor a standing ankle's own height may lie and
 * still stand on it, metres (provisional: a sole's give).
 */
export const CLIMB_STAIRS_CARRY_FLOOR: number = 0.02;

/*
 * A foot's plant windows, in order.
 */
function footPlants(
  contacts: readonly IAutoMovieMotionHumanContactWindow[],
  part: IAutoMovieMotionHumanContactWindow["part"],
): IAutoMovieMotionHumanContactWindow[] {
  return contacts
    .filter(
      (w: IAutoMovieMotionHumanContactWindow): boolean =>
        w.part === part && w.kind === "plant",
    )
    .sort(
      (
        a: IAutoMovieMotionHumanContactWindow,
        b: IAutoMovieMotionHumanContactWindow,
      ): number => a.start - b.start,
    );
}

/*
 * Whether the body already stands on the moving prop at the climb's start, a
 * rider on an escalator's steps rather than one boarding from the floor: its
 * feet stand raised off the world floor, which only the prop beneath them
 * holds up.
 * Parameter context: The action's context.
 * Returns: Whether the feet stand above the world floor.
 */
export function climbStairsCarryBoarded({
  entry: { feet },
  body,
}: IClimbStairsCarryBoarding): boolean {
  const floor: number = body.measure.ankleHeight + CLIMB_STAIRS_CARRY_FLOOR;
  return feet.left.ankle.y > floor && feet.right.ankle.y > floor;
}
