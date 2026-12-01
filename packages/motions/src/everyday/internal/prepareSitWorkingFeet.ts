import {
  AutoMovieEngineGravity,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSit,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { unloadedFoot } from "../../carrier/internal/unloadedFoot";
import { walkLongestStep } from "../../compose/locomotion/walkLongestStep";
import { walkWalking } from "../../compose/locomotion/walkWalking";
import { hipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { seated } from "./seated";
import { sitPlace } from "./sitPlace";
import { prepareWalkFootSwing } from "../../compose/locomotion/walkFoot";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { prepareStandingLegs } from "../../compose/locomotion/prepareStandingLegs";
import { standRoot } from "../../compose/locomotion/standRoot";
import { STAND_DROP } from "../../compose/locomotion/STAND_DROP";
import { WALK_FROUDE } from "../../compose/locomotion/WALK_FROUDE";

/*
 * A fixed work seat may need a short stance adjustment before lowering. Find
 * where the ankles' sagittal reach intervals overlap at the seat, then use two
 * flat-to-flat gait swings to move the feet to the closest admissible stance.
 * Ordinary seats keep their existing admission and planted feet.
 */
export function prepareSitWorkingFeet(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
  initial: Feet,
  goal: IAutoMovieVector3,
  pitch: number,
  joints: IAutoMovieMotionHumanPosture["joints"],
): IWorkingFeet | undefined {
  const {
    body,
    entry,
    params: { seat },
  } = context;
  if (seat.workingSeat !== true) return undefined;
  const angles = { yaw: seat.yaw, pitch, roll: 0 };
  const hips: Feet = hipJoints(
    body,
    seated.root(body, goal, angles),
    humanPostureHeading(angles),
  );
  const radians: number = (seat.yaw * Math.PI) / 180;
  const forward: IAutoMovieVector3 = {
    x: Math.sin(radians),
    y: 0,
    z: Math.cos(radians),
  };
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  let intervals: AutoMovieFootShift[] = [[-Infinity, Infinity]];
  for (const side of sides) {
    const [shortest, longest] = sitPlace.band(body, side);
    const away: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      initial[side],
      hips[side],
    );
    const ahead: number = AutoMovieEngineVector3.dot(away, forward);
    const lateral: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      away,
      AutoMovieEngineVector3.scale(forward, ahead),
    );
    const outside: number = AutoMovieEngineVector3.dot(lateral, lateral);
    const farSquared: number = longest * longest - outside;
    if (farSquared < 0) return undefined;

    // The outer reach bounds the sagittal line. The inner reach can cut a
    // gap in it, leaving legal placements on either side of the hip.
    const far: number = Math.sqrt(farSquared);
    const nearSquared: number = shortest * shortest - outside;
    const near: number = Math.sqrt(Math.max(0, nearSquared));
    const reachable: readonly AutoMovieFootShift[] =
      nearSquared > 0
        ? [
            [-far - ahead, -near - ahead],
            [near - ahead, far - ahead],
          ]
        : [[-far - ahead, far - ahead]];
    intervals = intervals.flatMap(([lower, upper]) =>
      reachable.flatMap(([start, end]): AutoMovieFootShift[] => {
        const first: number = Math.max(lower, start);
        const last: number = Math.min(upper, end);
        return first <= last ? [[first, last]] : [];
      }),
    );
  }
  if (intervals.some(([lower, upper]) => lower <= 0 && upper >= 0))
    return undefined;

  const hipHeight: number = body.measure.hipHeight;
  const stepLimit: number = walkLongestStep() * hipHeight;
  let shift: number | undefined;
  for (const [lower, upper] of intervals) {
    if (lower > stepLimit || upper < -stepLimit) continue;

    // Keep the stance inside the reach band by the standing allowance,
    // reduced only when the interval or step limit leaves less room.
    const room: number = Math.min(STAND_DROP, (upper - lower) / 2);
    const nearest: number =
      lower > 0
        ? Math.min(lower + room, stepLimit)
        : Math.max(upper - room, -stepLimit);
    if (shift === undefined || Math.abs(nearest) < Math.abs(shift))
      shift = nearest;
  }
  if (shift === undefined) return undefined;
  const displacement: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    forward,
    shift,
  );
  const feet: Feet = {
    left: AutoMovieEngineVector3.add(initial.left, displacement),
    right: AutoMovieEngineVector3.add(initial.right, displacement),
  };
  const yaw: number = entry.posture.yaw;
  const legs: ReturnType<typeof prepareStandingLegs> = prepareStandingLegs(
    body,
    yaw,
  );
  const fromRoot: IAutoMovieVector3 = standRoot(body, initial, yaw);
  const toRoot: IAutoMovieVector3 = standRoot(body, feet, yaw);
  const next: IAutoMovieMotionHumanPosture = {
    root: toRoot,
    yaw,
    pitch: 0,
    roll: 0,
    joints,
    limbs: legs(toRoot, feet),
  };
  const gait = walkWalking(WALK_FROUDE.slow);
  const speed: number = Math.sqrt(
    gait.froude * AutoMovieEngineGravity.STANDARD * hipHeight,
  );
  const step: number =
    Math.max(Math.abs(shift), gait.step(gait.froude) * hipHeight) / speed;
  const duration: number = sides.length * step;
  const earliest: AutoMovieHumanSide =
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(initial.right, initial.left),
      displacement,
    ) > 0
      ? "right"
      : "left";
  const order: readonly AutoMovieHumanSide[] =
    earliest === "left" ? sides : ["right", "left"];
  const before: IAutoMovieMotionHumanPosture["limbs"] = legs(fromRoot, initial);
  const swings: ReturnType<typeof prepareWalkFootSwing>[] = order.map(
    (side: AutoMovieHumanSide) =>
      prepareWalkFootSwing(body, side, {
        from: {
          ankle: initial[side],
          rotation: before[`${side}Leg`]!.rotation!,
          toes: 0,
        },
        to: {
          ankle: feet[side],
          rotation: next.limbs[`${side}Leg`]!.rotation!,
          toes: 0,
        },
        seconds: step,
        velocity: { x: 0, y: 0, z: 0 },
        lift: gait.lift,
      }),
  );
  const lower: ReturnType<typeof prepareLowerHumanPosture> =
    prepareLowerHumanPosture(body);
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    plant(order[1]!, 0, step / duration),
    plant(order[0]!, step / duration, 1),
  ];
  return {
    feet,
    entry: next,
    prefix: {
      duration,
      events: [],
      contacts,
      posture: (time, _channels, resolution): IAutoMovieMotionHumanPosture => {
        if (time <= 0) return entry.posture;
        if (time >= duration) return next;
        const index: number = Math.floor(time / step);
        const side: AutoMovieHumanSide = order[index]!;
        const swing = swings[index]!((time - index * step) / step);
        const ankles: Feet = {
          ...(index === 0 ? initial : feet),
          [side]: swing.placement.ankle,
        };
        // The pelvis progresses over the ankle midpoint. A lifted ankle
        // must not raise the pelvis above the stance ankle's floor.
        const root: IAutoMovieVector3 = {
          ...standRoot(body, ankles, yaw),
          y: fromRoot.y + ((toRoot.y - fromRoot.y) * time) / duration,
        };
        const limbs: IAutoMovieMotionHumanPosture["limbs"] = legs(root, ankles);
        const leg: IAutoMovieHumanLimbGoal = limbs[`${side}Leg`]!;
        // The stepping foot bears nothing: its ankle stays within what a
        // weightless ankle reaches.
        const hip: IAutoMovieVector3 = hipJoints(
          body,
          root,
          humanPostureHeading({ yaw, pitch: 0, roll: 0 }),
          joints.hips,
        )[side];
        limbs[`${side}Leg`] = unloadedFoot(body, hip, {
          ...leg,
          rotation: swing.placement.rotation,
          planted: false,
          contact: undefined,
        });
        return lower({ ...next, root, limbs }, resolution);
      },
    },
  };

  function plant(
    side: AutoMovieHumanSide,
    from: number,
    to: number,
  ): IAutoMovieMotionHumanContactWindow {
    const part: IAutoMovieMotionHumanContactWindow["part"] = `${side}Foot`;
    return {
      part,
      kind: "plant",
      from,
      to,
      support: HumanSupportFrame.contact(context, part),
    };
  }
}

/*
 * The fixed work seat's foot preparation and its timing composition.
 */
export namespace prepareSitWorkingFeet {
  /*
   * Prepend the working feet's steps while preserving the descent's relative
   * times.
   * Parameter prefix: The two steps onto the final deck footprints.
   * Parameter lowering: The original sit descent and its seat-contact windows.
   * Returns: The two phases in one sit plan.
   */
  export function prepend(
    prefix: IAutoMovieMotionHumanActionPlan,
    lowering: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanActionPlan {
    const duration: number = prefix.duration + lowering.duration;
    function share(at: number): number {
      return (prefix.duration + at * lowering.duration) / duration;
    }
    return {
      ...lowering,
      duration,
      contact:
        lowering.contact === undefined
          ? undefined
          : lowering.contact + prefix.duration,
      events: lowering.events.map((event) => ({
        ...event,
        share: share(event.share),
      })),
      contacts: [
        ...prefix.contacts.map((contact) => ({
          ...contact,
          from: (contact.from * prefix.duration) / duration,
          to: (contact.to * prefix.duration) / duration,
        })),
        ...lowering.contacts.map((contact) => ({
          ...contact,
          from: share(contact.from),
          to: share(contact.to),
        })),
      ],
      posture: (second, ...loan) =>
        second < prefix.duration
          ? prefix.posture(second, ...loan)
          : lowering.posture(second - prefix.duration, ...loan),
    };
  }
}

type Feet = Record<AutoMovieHumanSide, IAutoMovieVector3>;

/*
 * Inclusive bounds of a sagittal ankle displacement in metres.
 */
type AutoMovieFootShift = readonly [number, number];

interface IWorkingFeet {
  feet: Feet;
  entry: IAutoMovieMotionHumanPosture;
  prefix: IAutoMovieMotionHumanActionPlan;
}
