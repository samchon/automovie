import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClimbStairsFlight,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanSupportCarry } from "../../carrier/internal/HumanSupportCarry";
import { prepareSwungArms } from "../../carrier/internal/swungArms";
import { prepareHipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { composeMotionHumanAction } from "../internal/composeMotionHumanAction";
import { humanBaseStill } from "../internal/humanBaseStill";
import type { IHumanPlan } from "../prepared/IHumanPlan";
import { planHumanAction } from "../prepared/planHumanAction";
import { motionClock } from "../internal/motionClock";
import { prepareClimbStairsCarry } from "./climbStairsCarry";
import { prepareClimbStairsFeet } from "./climbStairsFeet";
import type { IClimbStairsFeetFoot } from "./climbStairsFeet";
import { prepareClimbStairsPelvis } from "./climbStairsPelvis";
import { climbStairsPlants } from "./climbStairsPlants";
import { prepareClimbStairsProfile } from "./climbStairsProfile";
import { prepareClimbStairsRail } from "./climbStairsRail";
import { prepareClimbStairsRocker } from "./climbStairsRocker";
import { prepareClimbStairsSwing } from "./climbStairsSwing";
import { prepareClimbStairsToes } from "./climbStairsToes";
import { prepareClimbStairsWeight } from "./climbStairsWeight";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { climbStairsPrintsSchedule } from "./climbStairsPrints";
import { standFootprints } from "../locomotion/stand";
import { prepareClimbStairsFlightFlight } from "./climbStairsFlight";
import { prepareClimbStairsPrints } from "./climbStairsPrints";
import { preparePlaceClimbStairsToes } from "./climbStairsToes";
import { climbStairsCarryBoarded } from "./climbStairsCarry";
import { prepareHumanTrunkPoseIncline } from "../internal/humanTrunkPoseIncline";
import { prepareHumanTrunkPosePivot } from "../internal/humanTrunkPosePivot";
import { prepareStandRoot } from "../locomotion/standRoot";
import type { IClimbStairsPrintsEntry } from "./climbStairsPrints";
import type { IClimbStairsPrintsMove } from "./climbStairsPrints";
import { WALK_ROOT_REFERENCE_HIP } from "../locomotion/walkRoot";
import type { IStandFootprints } from "../locomotion/stand";
import type { IClimbStairsPrintsPrints } from "./climbStairsPrints";
import { CLIMB_STAIRS_BOUNDS_EDGE_MARGIN } from "./climbStairsBounds";
import type { IClimbStairsPrintsStep } from "./climbStairsPrints";
import type { IClimbStairsToesFrame } from "./climbStairsToes";
import { prepareHumanFrame } from "../../posture/internal/humanFramePrepare";
import type { IHumanFramePrepared } from "../../posture/internal/IHumanFramePrepared";
import type { IAutoMovieMotionHumanTrunk } from "@automovie/interface";
import { WALK_LEAN } from "../locomotion/WALK_LEAN";

/*
 * The solver behind `AutoMovieMotionHumanStep.climbing` and `climb`: a flight
 * of stairs climbed step over step or step by step from standing before its
 * first nosing, ending with both feet on the last tread.
 *
 * Each foot lands with the middle of its sole on the middle of its tread at
 * its standing lateral place (`climbStairsPrints`); a swinging foot takes the
 * shortest path over the flight that keeps every sole point above the surface
 * under it and `stairs.clearance` above each edge it passes
 * (`climbStairsSwing`); the pelvis moves between the stances on minimum-jerk
 * progress over the middle of the feet, as high as both legs reach
 * (`climbStairsPelvis`, `lowerHumanPosture`); the heel rises about the ball as
 * the toes extend (`climbStairsToes`); the trunk inclines by `stairs.lean`
 * going up and a walk's inclination going down, shared by the lumbopelvic
 * rhythm. The cadence is 90 steps a minute (Mian, Narici, Minetti and
 * Baltzopoulos 2007, Gait Posture 26:463) scaled by the square root of the hip
 * height (Alexander 1984); each swing takes `stairs.swingShare` of a step.
 */

/*
 * Steps a minute at the reference hip height (Mian et al. 2007).
 */
export const CLIMB_STAIRS_STEP_CADENCE: number = 90;

/*
 * The defaults a climb reads, as the owner read them.
 */
export interface IClimbStairsStepValues {
  /*
   * How far above an edge a swinging sole passes it, metres.
   */
  clearance: number;

  /*
   * The least distance a planted sole keeps from an edge, metres.
   */
  edge: number;

  /*
   * The share of a step the foot swings.
   */
  swing: number;

  /*
   * The trunk's forward inclination ascending, degrees.
   */
  lean: number;

  /*
   * The first nosing's distance ahead of the toes when none is given,
   * metres.
   */
  start: number;

  /*
   * Each step's relative duration, in step order, positive: the steps share
   * the time to the arrival in these proportions.
   */
  durations: readonly number[];
}

/*
 * The steps a flight takes and their period at the body's stair cadence.
 * Parameter body: The body.
 * Parameter props: The tread count and the pattern.
 * Returns: The step count and the step period, seconds.
 */
export function climbStairsStepTiming(
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
  props: IAutoMovieMotionHumanStep.IClimbing,
): { steps: number; period: number } {
  const count: number = AutoMovieMotionHumanRefusal.Bound.whole("count", props.count);
  const steps: number = props.pattern === "stepByStep" ? 2 * count : count + 1;
  return {
    steps,
    period:
      (60 / CLIMB_STAIRS_STEP_CADENCE) *
      Math.sqrt(body.measure.hipHeight / WALK_ROOT_REFERENCE_HIP),
  };
}

/*
 * The climb's motion: its root, trunk, legs and arms over the whole act, the
 * feet's plant windows, the rail's grip window and the steps' events, less
 * those the phases name.
 * Parameter context: The occurrence's context.
 * Parameter props: The flight, the pattern, the lead, the prop and the rail.
 * Parameter values: The defaults read.
 * Returns: The plan.
 * When the flight refuses the stairs, or the rail is absent or out of reach.
 */
export function planHumanClimb<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IClimb<Instant>,
  values: IClimbStairsStepValues,
): IHumanPlan {
  const plan: IHumanPlan = planHumanAction(climb(context, props, values), context);
  const own: readonly string[] = props.phases
    .events()
    .map((event: IAutoMovieMotionEvent): string => event.name);
  return {
    ...plan,
    events: plan.events.filter(
      (event: IAutoMovieMotionEvent): boolean => !own.includes(event.name),
    ),
  };
}

/*
 * The climb's plan over the act's duration.
 */
function climb<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  p: IAutoMovieMotionHumanStep.IClimb<Instant>,
  values: IClimbStairsStepValues,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const lead: AutoMovieHumanSide = p.lead ?? "right";
  // The feet leave the floor from the entry; the treads repeat the settled
  // stance's flat feet (`stand.footprints`).
  const stood: IStandFootprints = standFootprints(context);
  const standing: IAutoMovieMotionHumanPosture = stood.standing;
  const entered: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> =
    stood.entered;
  const flats: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> =
    stood.settled;
  const yaw: number = standing.yaw;
  const stairs: IAutoMovieMotionHumanClimbStairsFlight.IFlight =
    prepareClimbStairsFlightFlight(body)(standing, p, values.start);
  const framed: IHumanFramePrepared = prepareHumanFrame(stairs.frame);
  const sign: number = stairs.direction === "up" ? 1 : -1;

  // Footprints: the settled flat sole on its tread at the standing lateral
  // place.
  const footing: IClimbStairsPrintsPrints = prepareClimbStairsPrints(
    body,
    entered,
    flats,
    stairs,
    framed,
    sign,
    values.edge,
  );
  const goals: IClimbStairsPrintsPrints["goals"] = footing.goals;
  const print: IClimbStairsPrintsPrints["print"] = footing.print;

  // The height asked of a swinging ankle along the flight: every sole point
  // on or above the surface under it, and the clearance above an edge it is
  // passing.
  const profile: (z: number) => number = prepareClimbStairsProfile(
    stairs,
    values.edge - CLIMB_STAIRS_BOUNDS_EDGE_MARGIN,
    values.clearance,
  );

  // The step schedule: which foot goes to which tread, in order.
  const steps: IClimbStairsPrintsStep[] = climbStairsPrintsSchedule(
    p.pattern ?? "stepOverStep",
    stairs.count,
    lead,
  );

  // The clock: the steps share the time to the arrival in their relative
  // durations, the swing at the end of each, and the feet hold on the last
  // tread to the end.
  const duration: number = p.phases.end;
  const { moves, instants }: IClimbStairsSchedule = scheduleClimbStairs(
    steps,
    values,
    p.phases.time(p.end),
    duration,
  );
  const clock: IAutoMovieMotionClock = motionClock(duration, instants);
  const rightLoad: (t: number) => number = prepareClimbStairsWeight(
    moves,
    duration,
  );

  // The root as high as both legs reach from it.
  const lower: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture = prepareLowerHumanPosture(body)();
  function reached(
    posture: IAutoMovieMotionHumanPosture,
    left: IAutoMovieMotionHumanFoot.IPlacement,
    right: IAutoMovieMotionHumanFoot.IPlacement,
  ): IAutoMovieVector3 {
    return lower({
      ...posture,
      limbs: {
        ...posture.limbs,
        leftLeg: goals.left(posture, left, true),
        rightLeg: goals.right(posture, right, true),
      },
    }).root;
  }
  // The stances: both feet after each step, and the root over their middle
  // as high as both legs reach from it.
  const rootOver: ReturnType<typeof prepareStandRoot> = prepareStandRoot(body);
  function stanceOn(
    left: IAutoMovieMotionHumanFoot.IPlacement,
    right: IAutoMovieMotionHumanFoot.IPlacement,
  ): IAutoMovieVector3 {
    const root: IAutoMovieVector3 = rootOver(
      { left: left.ankle, right: right.ankle },
      yaw,
    );
    return reached(
      {
        ...standing,
        root: {
          ...root,
          y: root.y + Math.abs(left.ankle.y - right.ankle.y) / 2,
        },
      },
      left,
      right,
    );
  }
  const leftPrints: IClimbStairsPrintsEntry[] = [{ print: print.left(0) }];
  const rightPrints: IClimbStairsPrintsEntry[] = [{ print: print.right(0) }];
  const stance: IAutoMovieVector3[] = [standing.root];
  for (const move of moves) {
    if (move.side === "left")
      leftPrints.push({ print: print.left(move.level), move });
    else rightPrints.push({ print: print.right(move.level), move });
    stance.push(
      stanceOn(
        leftPrints.at(-1)!.print.placement,
        rightPrints.at(-1)!.print.placement,
      ),
    );
  }
  const prints: Record<AutoMovieHumanSide, readonly IClimbStairsPrintsEntry[]> =
    { left: leftPrints, right: rightPrints };

  // A swinging foot's path over the flight, lifted before it travels.
  const footAt: ReturnType<typeof prepareClimbStairsFeet> =
    prepareClimbStairsFeet(prints, {
      left: prepareClimbStairsSwing(framed, footing.required.left(profile)),
      right: prepareClimbStairsSwing(framed, footing.required.right(profile)),
    });
  const rootAt: (t: number) => IAutoMovieVector3 = prepareClimbStairsPelvis(
    stance,
    moves,
    duration,
  );

  // The trunk inclines forward over the climb, more ascending than on the
  // level, shared by the pelvis and the spine.
  const inclined: IAutoMovieMotionHumanTrunk.IInclineResult =
    prepareHumanTrunkPoseIncline()(
      body.upright.joints,
      p.direction === "down" ? WALK_LEAN : values.lean,
    );
  const inclination: IAutoMovieMotionHumanLean.IAngles = {
    pitch: inclined.pitch,
    roll: 0,
  };
  const pivot: ReturnType<typeof prepareHumanTrunkPosePivot> =
    prepareHumanTrunkPosePivot(body);
  // The pelvis and both feet at a second, the root as high as both legs
  // reach (`prepareLowerHumanPosture`, closed form).
  function frameAt(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IClimbStairsFrame {
    const placed: IAutoMovieMotionHumanPosture = pivot(
      {
        ...posture,
        root: rootAt(t),
        yaw,
        joints: { ...posture.joints, ...inclined.joints },
      },
      inclination,
    );
    // The root stays where the swinging leg reaches its foot too, so the
    // foot keeps its clearing path.
    const feet: IClimbStairsFrame["feet"] = {
      left: footAt.left(t),
      right: footAt.right(t),
    };
    const root: IAutoMovieVector3 = reached(
      placed,
      feet.left.placement,
      feet.right.placement,
    );
    return { placed, feet, root };
  }
  const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  const flexions: Record<AutoMovieHumanSide, (t: number) => number[]> =
    prepareClimbStairsToes({
      end: duration,
      prints,
      frameAt: (t): IClimbStairsToesFrame => {
        const { placed, feet, root } = frameAt(standing, t);
        return {
          feet,
          hips: hipsOf(root, humanPostureHeading(placed), placed.joints.hips),
        };
      },
      rightLoad,
      rockers: prepareClimbStairsRocker(body, prints),
    });
  const leftLeg: ClimbStairsLeg = prepareClimbStairsLeg(
    body,
    "left",
    goals.left,
    yaw,
    flexions.left,
  );
  const rightLeg: ClimbStairsLeg = prepareClimbStairsLeg(
    body,
    "right",
    goals.right,
    yaw,
    flexions.right,
  );
  const legs: IAutoMovieMotionHumanPrimitive = {
    channels: ["root", "trunk", "leftLeg", "rightLeg"],
    reads: ["root", "trunk", "leftLeg", "rightLeg"],
    start: 0,
    end: duration,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      _before?: IAutoMovieMotionHumanPrimitive.Reader,
    ): IAutoMovieMotionHumanPosture => {
      const { placed, feet, root }: IClimbStairsFrame = frameAt(posture, t);
      const left: IClimbStairsLegStep = leftLeg(t, root, feet.left);
      const right: IClimbStairsLegStep = rightLeg(t, root, feet.right);
      return {
        ...placed,
        root,
        joints: {
          ...placed.joints,
          ...(left.toes === undefined ? {} : { leftToes: left.toes }),
          ...(right.toes === undefined ? {} : { rightToes: right.toes }),
        },
        limbs: { ...posture.limbs, leftLeg: left.goal, rightLeg: right.goal },
      };
    },
  };

  // Plant windows between each foot's swings, on the floor or on the flight.
  const contacts: IAutoMovieMotionHumanContactWindow[] = climbStairsPlants(
    prints,
    duration,
    {
      floor: stairs.frame.origin.y,
      riser: stairs.riser,
      sign,
      ...(p.on === undefined ? {} : { on: p.on }),
    },
  );

  // The steps over the standing entry: the plants are the part's own, so
  // the legs' claim leaves them whole, and the steps' instants are its
  // events.
  const planned: IAutoMovieMotionHumanActionPlan = {
    ...composeMotionHumanAction({
      base: humanBaseStill(duration, standing),
      clock: p.phases.clock,
      primitives: [legs],
    }),
    events: [...p.phases.events(), ...clock.events()],
    contacts,
  };
  const prop: IAutoMovieMotionHumanPropReader | undefined =
    p.on === undefined ? undefined : context.prop(p.on);
  const railed: IAutoMovieMotionHumanActionPlan =
    p.rail === undefined
      ? planned
      : prepareClimbStairsRail(context, planned, p.rail, p.on, prop);

  // A flight on a moving prop is planned where it stood at the start and
  // carried by the prop. A rider already on it (an escalator's inclined
  // steps) is carried whole from the start, as a walk on a moving support
  // is; one boarding it from the floor (a turning disc's raised deck) is
  // carried footprint by footprint, a floor print staying in the world and a
  // tread print riding from its touchdown (`prepareClimbStairsCarry`).
  const moved: IAutoMovieMotionHumanActionPlan =
    p.on === undefined || prop?.prop.motion === undefined
      ? railed
      : climbStairsCarryBoarded(context)
        ? HumanSupportCarry.on(context, railed, p.on)
        : prepareClimbStairsCarry(context.offset, railed, p.on, prop);
  // The arms the climb leaves hanging are let out of the thighs the steps
  // raise and spread under them (`prepareSwungArms`); a hand on the rail is
  // the rail's.
  return prepareSwungArms(
    moved,
    body,
    (["left", "right"] as const).filter(
      (side: AutoMovieHumanSide): boolean => p.rail?.hand !== side,
    ),
  );
}

/* The placed posture and scheduled feet shared by preparation and playback. */
interface IClimbStairsFrame {
  placed: IAutoMovieMotionHumanPosture;
  feet: IClimbStairsToesFrame["feet"];
  root: IAutoMovieVector3;
}

/*
 * A climb's steps over their swings and the instants they name.
 */
interface IClimbStairsSchedule {
  moves: readonly IClimbStairsPrintsMove[];
  instants: readonly IAutoMovieMotionClockInstant[];
}

/*
 * The steps over the time to the arrival, seconds, shared in their relative
 * durations.
 */
function scheduleClimbStairs(
  steps: readonly IClimbStairsPrintsStep[],
  values: Pick<IClimbStairsStepValues, "durations" | "swing">,
  arrival: number,
  duration: number,
): IClimbStairsSchedule {
  const weights: readonly number[] = values.durations;
  const total: number = weights.reduce((a: number, b: number): number => a + b, 0);
  const moves: IClimbStairsPrintsMove[] = [];
  const instants: IAutoMovieMotionClockInstant[] = [];
  let landed: number = 0;
  for (const [j, step] of steps.entries()) {
    const period: number = (arrival * weights[j]!) / total;
    landed = j === steps.length - 1 ? arrival : landed + period;
    const off: number = landed - values.swing * period;
    moves.push({
      ...step,
      start: Math.min(duration, off),
      end: Math.min(duration, landed),
    });
    instants.push(
      { name: `toeOff${j + 1}`, time: off },
      { name: `treadContact${j + 1}`, time: landed },
    );
  }
  return { moves, instants };
}

/*
 * A leg of the climb at a second: its toes' angles where they extend, degrees,
 * and its goal.
 */
interface IClimbStairsLegStep {
  toes: [number, number, number] | undefined;
  goal: IAutoMovieHumanLimbGoal;
}

/*
 * A leg's goal at a second, under a root, for its foot.
 */
type ClimbStairsLeg = (
  t: number,
  root: IAutoMovieVector3,
  foot: IClimbStairsFeetFoot,
) => IClimbStairsLegStep;

/*
 * One leg of the climb, its heel risen about the ball by the toes' prepared
 * extension.
 */
function prepareClimbStairsLeg(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  goal: IClimbStairsPrintsPrints["goals"]["left"],
  yaw: number,
  extension: (t: number) => number[],
): ClimbStairsLeg {
  const contact: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    "mtp",
  )();
  const place: ReturnType<typeof preparePlaceClimbStairsToes> =
    preparePlaceClimbStairsToes(body, side);
  return (
    t: number,
    root: IAutoMovieVector3,
    foot: IClimbStairsFeetFoot,
  ): IClimbStairsLegStep => {
    const flexion: number = Math.max(0, extension(t)[0]!);
    return {
      toes: flexion === 0 ? undefined : [flexion, 0, 0],
      goal: {
        ...goal(
          { root, yaw },
          place(foot.placement, flexion),
          foot.print !== undefined,
        ),
        contact,
      },
    };
  };
}
