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
import { prepareUnloadedFoot } from "../../internal/foot-support/prepareUnloadedFoot";
import { STAND_DROP } from "../../internal/locomotion/STAND_DROP";
import { WALK_FROUDE } from "../../internal/gait-admission/WALK_FROUDE";
import { prepareStandRoot } from "../../internal/locomotion/prepareStandRoot";
import { prepareStandingLegs } from "../../internal/foot-support/prepareStandingLegs";
import { prepareWalkFootSwing } from "../../internal/walk-foot-contacts/prepareWalkFootSwing";
import { walkLongestStep } from "../../internal/locomotion/walkLongestStep";
import { walkWalking } from "../../internal/locomotion/walkWalking";
import { mapHumanActionPlan } from "../../internal/action-preparation/mapHumanActionPlan";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import { prepareHipJoints } from "../../internal/rider-placement/equestrian/prepareHipJoints";
import { prepareLowerHumanPosture } from "../../internal/body-kinematics/prepareLowerHumanPosture";
import { seated } from "./seated";
import { sitPlace } from "./sitPlace";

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
  const hipsAt: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  const hips: Feet = hipsAt(
    seated.prepareRoot(body)(goal, angles),
    humanPostureHeading(angles),
  );
  const radians: number = (seat.yaw * Math.PI) / 180;
  const forward: IAutoMovieVector3 = {
    x: Math.sin(radians),
    y: 0,
    z: Math.cos(radians),
  };
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  // The sagittal shifts one ankle may take, or none where its hip is out of
  // reach.
  function reachOf(
    side: AutoMovieHumanSide,
    ankle: IAutoMovieVector3,
    hip: IAutoMovieVector3,
  ): readonly AutoMovieFootShift[] | undefined {
    const [shortest, longest] = sitPlace.band(body, side);
    const away: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(ankle, hip);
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
    return nearSquared > 0
      ? [
          [-far - ahead, -near - ahead],
          [near - ahead, far - ahead],
        ]
      : [[-far - ahead, far - ahead]];
  }
  function narrowed(
    current: readonly AutoMovieFootShift[],
    reachable: readonly AutoMovieFootShift[],
  ): AutoMovieFootShift[] {
    return current.flatMap(([lower, upper]) =>
      reachable.flatMap(([start, end]): AutoMovieFootShift[] => {
        const first: number = Math.max(lower, start);
        const last: number = Math.min(upper, end);
        return first <= last ? [[first, last]] : [];
      }),
    );
  }
  const leftReach: readonly AutoMovieFootShift[] | undefined = reachOf(
    "left",
    initial.left,
    hips.left,
  );
  if (leftReach === undefined) return undefined;
  const afterLeft: AutoMovieFootShift[] = narrowed(
    [[-Infinity, Infinity]],
    leftReach,
  );
  const rightReach: readonly AutoMovieFootShift[] | undefined = reachOf(
    "right",
    initial.right,
    hips.right,
  );
  if (rightReach === undefined) return undefined;
  const intervals: AutoMovieFootShift[] = narrowed(afterLeft, rightReach);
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
  const legs: ReturnType<ReturnType<typeof prepareStandingLegs>> =
    prepareStandingLegs(body)(yaw);
  const rootOf: ReturnType<typeof prepareStandRoot> = prepareStandRoot(body);
  const fromRoot: IAutoMovieVector3 = rootOf(initial, yaw);
  const toRoot: IAutoMovieVector3 = rootOf(feet, yaw);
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
  // The leg goal of a side in a set of limbs.
  function legOf(
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    side: AutoMovieHumanSide,
  ): IAutoMovieHumanLimbGoal {
    return side === "left" ? limbs.leftLeg! : limbs.rightLeg!;
  }
  // One step of the walk: the foot that swings, with its swing.
  function prepareStep(side: AutoMovieHumanSide): IStep {
    return {
      side,
      swing: prepareWalkFootSwing(body, side, {
        from: {
          ankle: initial[side],
          rotation: legOf(before, side).rotation!,
          toes: 0,
        },
        to: {
          ankle: feet[side],
          rotation: legOf(next.limbs, side).rotation!,
          toes: 0,
        },
        end: step,
        velocity: { x: 0, y: 0, z: 0 },
        lift: gait.lift,
      }),
    };
  }
  const steps: readonly IStep[] = order.map(prepareStep);
  const lower: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(body)();
  const unload: ReturnType<typeof prepareUnloadedFoot> =
    prepareUnloadedFoot(body);
  const heading: ReturnType<typeof humanPostureHeading> = humanPostureHeading({
    yaw,
    pitch: 0,
    roll: 0,
  });
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    plant(order[1]!, 0, step / duration),
    plant(order[0]!, step / duration, 1),
  ];
  return {
    feet,
    entry: next,
    prefix: {
      end: duration,
      events: [],
      contacts,
      posture: (t): IAutoMovieMotionHumanPosture => {
        if (t <= 0) return entry.posture;
        if (t >= duration) return next;
        const index: number = Math.floor(t / step);
        const { side, swing: swingAt }: IStep = steps[index]!;
        const swing = swingAt((t - index * step) / step);
        const stood: Feet = index === 0 ? initial : feet;
        const ankles: Feet =
          side === "left"
            ? { ...stood, left: swing.placement.ankle }
            : { ...stood, right: swing.placement.ankle };
        // The pelvis progresses over the ankle midpoint. A lifted ankle
        // must not raise the pelvis above the stance ankle's floor.
        const root: IAutoMovieVector3 = {
          ...rootOf(ankles, yaw),
          y: fromRoot.y + ((toRoot.y - fromRoot.y) * t) / duration,
        };
        const limbs: IAutoMovieMotionHumanPosture["limbs"] = legs(root, ankles);
        const leg: IAutoMovieHumanLimbGoal = legOf(limbs, side);
        // The stepping foot bears nothing: its ankle stays within what a
        // weightless ankle reaches.
        const hip: IAutoMovieVector3 = hipsAt(root, heading, joints.hips)[
          side
        ];
        const unloaded: IAutoMovieHumanLimbGoal = unload(hip, {
          ...leg,
          rotation: swing.placement.rotation,
          planted: false,
          contact: undefined,
        });
        return lower({
          ...next,
          root,
          limbs:
            side === "left"
              ? { ...limbs, leftLeg: unloaded }
              : { ...limbs, rightLeg: unloaded },
        });
      },
    },
  };

  function plant(
    side: AutoMovieHumanSide,
    start: number,
    end: number,
  ): IAutoMovieMotionHumanContactWindow {
    const part: IAutoMovieMotionHumanContactWindow["part"] = `${side}Foot`;
    return {
      part,
      kind: "plant",
      start: start,
      end: end,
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
    return mapHumanActionPlan(lowering, (source) => join(prefix, source));
  }

  function join(
    prefix: IAutoMovieMotionHumanActionPlan,
    lowering: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanActionPlan {
    const prefixEnd: number = prefix.end;
    const duration: number = prefixEnd + lowering.end;
    function ratio(u: number): number {
      return (prefixEnd + u * lowering.end) / duration;
    }
    function read(
      before: IAutoMovieMotionHumanActionPlan.Read,
      after: IAutoMovieMotionHumanActionPlan.Read,
    ): IAutoMovieMotionHumanActionPlan.Read {
      return (t, projection, evaluation) =>
        t < prefixEnd
          ? before(t, projection, evaluation)
          : after(t - prefixEnd, projection, evaluation);
    }
    function shift<Span extends { start: number; end: number }>(
      span: Span,
    ): Span {
      return {
        ...span,
        start: prefixEnd + span.start,
        end: prefixEnd + span.end,
      };
    }
    return {
      ...lowering,
      end: duration,
      events: [
        ...prefix.events,
        ...lowering.events.map((event) => ({
          ...event,
          time: prefixEnd + event.time,
        })),
      ],
      contacts: [
        ...prefix.contacts.map((contact) => ({
          ...contact,
          start: (contact.start * prefixEnd) / duration,
          end: (contact.end * prefixEnd) / duration,
        })),
        ...lowering.contacts.map((contact) => ({
          ...contact,
          start: ratio(contact.start),
          end: ratio(contact.end),
        })),
      ],
      ...(lowering.legsStill === undefined
        ? {}
        : { legsStill: shift(lowering.legsStill) }),
      ...(lowering.still === undefined ? {} : { still: shift(lowering.still) }),
      ...(lowering.follows === undefined
        ? {}
        : { follows: lowering.follows.map(shift) }),
      posture: read(
        prefix.posture.bind(prefix),
        lowering.posture.bind(lowering),
      ),
      preparePosture: (channels) =>
        read(
          prefix.preparePosture?.(channels) ?? prefix.posture.bind(prefix),
          lowering.preparePosture?.(channels) ?? lowering.posture.bind(lowering),
        ),
    };
  }
}

type Feet = Record<AutoMovieHumanSide, IAutoMovieVector3>;

/*
 * One step of the walk onto the working stance: the foot that swings, with its
 * prepared swing.
 */
interface IStep {
  side: AutoMovieHumanSide;
  swing: ReturnType<typeof prepareWalkFootSwing>;
}

/*
 * Inclusive bounds of a sagittal ankle displacement in metres.
 */
type AutoMovieFootShift = readonly [number, number];

interface IWorkingFeet {
  feet: Feet;
  entry: IAutoMovieMotionHumanPosture;
  prefix: IAutoMovieMotionHumanActionPlan;
}
