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
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportCarry } from "../../carrier/internal/HumanSupportCarry";
import { prepareStillStairsCarry } from "./internal/prepareStillStairsCarry";

/*
 * A flight climbed onto a moving prop, carried footprint by footprint: the
 * climb is planned in the world as the prop stood at its start, a foot on a
 * floor print stays where it stands in the world, and a foot on a tread aims at
 * where the tread will be at its touchdown and is carried by the prop from then
 * on, a swing passing from the one carry to the other on a minimum-jerk weight.
 * The root and the heading pass from the floor's stillness to the prop's carry
 * as the weight passes onto it, from the first tread touchdown to the last
 * floor print's lift.
 * Parameter offset: The action's film start, seconds.
 * Parameter plan: The climb planned in the world at the start.
 * Parameter prop: The moving prop the flight belongs to.
 * Parameter reader: The moving prop's world frame.
 * Returns: The carried plan.
 */
export function prepareClimbStairsCarry(
  offset: number,
  plan: IAutoMovieMotionHumanActionPlan,
  prop: string,
  reader: Pick<IAutoMovieMotionHumanPropReader, "frame">,
): IAutoMovieMotionHumanActionPlan {
  const duration: number = plan.end;
  const still: IAutoMovieMotionHumanSupportCarry.ICarry =
    prepareStillStairsCarry();
  const carry: ReturnType<typeof HumanSupportCarry.prepareOf> =
    HumanSupportCarry.prepareOf(
      reader.frame(offset),
      (t: number): IAutoMovieRigidTransform => reader.frame(t),
    );
  function prepareBorne(
    part: IAutoMovieMotionHumanContactWindow["part"],
  ): IBorne[] {
    return footPlants(plan.contacts, part).map(
      ({ support, start: from, end: to }: IAutoMovieMotionHumanContactWindow): IBorne => {
        const onProp: boolean =
          support.kind === "prop" && support.subject === prop;
        const touchdown: IAutoMovieMotionHumanSupportCarry.ICarry =
          onProp && from > 0 ? carry(offset + from * duration) : still;
        return {
          start: from,
          end: to,
          onProp,
          carry: onProp
            ? (ratio, now) => ratio >= from ? now : touchdown
            : () => still,
        };
      },
    );
  }
  const left: IBorne[] = prepareBorne("leftFoot");
  const right: IBorne[] = prepareBorne("rightFoot");
  const leftFoot: FootCarry = prepareFootCarry(left, still);
  const rightFoot: FootCarry = prepareFootCarry(right, still);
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
  function prepareRead(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (
      t: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
      evaluation?: IAutoMovieMotionHumanEvaluation,
    ): IAutoMovieMotionHumanPosture => {
      const clamped: number = Math.max(0, Math.min(duration, t));
      const made: IAutoMovieMotionHumanPosture = read(t, projection, evaluation);
      const ratio: number = clamped / duration;
      const now: IAutoMovieMotionHumanSupportCarry.ICarry =
        carry(offset + clamped);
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
        root: anchor,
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
            : { leftLeg: carriedGoal(leftLeg, leftFoot(ratio, leftLeg.point, now)) }),
          ...(rightLeg === undefined
            ? {}
            : {
                rightLeg: carriedGoal(rightLeg, rightFoot(ratio, rightLeg.point, now)),
              }),
        },
      };
    };
  }
  function preparePlan(
    source: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanActionPlan {
    const {
      still: _still,
      legsStill: _legsStill,
      prepare,
      preparePosture,
      ...moving
    } = source;
    return {
      ...moving,
      posture: prepareRead(source.posture),
      ...(preparePosture === undefined
        ? {}
        : {
            preparePosture: (
              channels: readonly AutoMovieMotionHumanChannel[],
            ): IAutoMovieMotionHumanActionPlan.Read =>
              prepareRead(preparePosture.call(source, channels)),
          }),
      ...(prepare === undefined
        ? {}
        : {
            prepare: (): IAutoMovieMotionHumanActionPlan =>
              preparePlan(prepare.call(source)),
          }),
    };
  }
  return preparePlan(plan);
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
  ratio: number,
  anchor: IAutoMovieVector3,
  now: IAutoMovieMotionHumanSupportCarry.ICarry,
) => IAutoMovieMotionHumanSupportCarry.ICarry;

/*
 * A foot's plant, its ends ratios of the climb, and what carries it.
 */
interface IBorne {
  start: number;
  end: number;
  onProp: boolean;
  carry: (
    ratio: number,
    now: IAutoMovieMotionHumanSupportCarry.ICarry,
  ) => IAutoMovieMotionHumanSupportCarry.ICarry;
}

/*
 * A foot's carry: its plants', and between two of them from the one to the
 * other.
 */
function prepareFootCarry(
  plants: readonly IBorne[],
  still: IAutoMovieMotionHumanSupportCarry.ICarry,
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
  const carries: readonly FootCarry[] = plants.map(
    (plant: IBorne, index: number): FootCarry => {
      const before: IBorne | undefined = plants[index - 1];
      return before === undefined
        ? (ratio, _anchor, now) => plant.carry(ratio, now)
        : prepareFootSwing(before, plant);
    },
  );
  return (ratio, anchor, now) => {
    const index: number = find(ratio);
    return index === carries.length
      ? final.carry(ratio, now)
      : carries[index]!(ratio, anchor, now);
  };
}

/*
 * A foot passing from one plant's carry to the next's over its swing.
 */
function prepareFootSwing(before: IBorne, next: IBorne): FootCarry {
  const ease: (u: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  const span: number = next.start - before.end;
  return (ratio, anchor, now) =>
    ratio >= next.start
      ? next.carry(ratio, now)
      : HumanSupportCarry.blend(
          before.carry(ratio, now),
          next.carry(ratio, now),
          anchor,
          ease((ratio - before.end) / span),
        );
}

/*
 * Companions of prepareClimbStairsCarry.
 */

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
