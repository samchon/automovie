import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanArmObservationMoved } from "../../arm-observation/IHumanArmObservationMoved";
import { prepareHumanArmObservationMoved } from "../../arm-observation/prepareHumanArmObservationMoved";
import { prepareDecodeHumanArm } from "../../arm-placement/prepareDecodeHumanArm";
import { prepareEncodeHumanArm } from "../../arm-placement/prepareEncodeHumanArm";
import { preparePlaceHumanArm } from "../../arm-placement/preparePlaceHumanArm";
import { HUMAN_ARM_PLANNED_STEP } from "../../arm-pose-planning/HUMAN_ARM_PLANNED_STEP";
import type { IContext as IHumanArmTrajectoryModelContext } from "../../arm-trajectory/human-arm-trajectory-model/IContext";
import { HUMAN_ARM_DIMENSIONS } from "../../arm-trajectory/kinematics/HUMAN_ARM_DIMENSIONS";
import type { IHumanArmTrajectoryContextProblem } from "../../arm-trajectory/kinematics/IHumanArmTrajectoryContextProblem";
import { prepareHumanArmSetup } from "../../arm-trajectory/kinematics/prepareHumanArmSetup";
import {
  prepareHumanArmTrajectoryContext,
} from "../../arm-trajectory/prepareHumanArmTrajectoryContext";
import { prepareSolveHumanArmDifferentialStep } from "../../arm-trajectory/prepareSolveHumanArmDifferentialStep";
import {
  prepareHumanArmTrajectoryInvalid,
} from "../../arm-trajectory/solver/prepareHumanArmTrajectoryInvalid";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareMotionIntervalProgress } from "../../phase-clock/prepareMotionIntervalProgress";
import { HUMAN_ARM_ELBOW_PROBE } from "./HUMAN_ARM_ELBOW_PROBE";
import { HUMAN_ARM_TIP_PROBE } from "./HUMAN_ARM_TIP_PROBE";
import { HUMAN_ARM_WRIST_PROBE } from "./HUMAN_ARM_WRIST_PROBE";

/*
 * A planned arm that follows a person who moves: the feed-forward plan
 * (`AutoMovieMotionHumanArmPlanned.planned`, the person as perceived when it
 * was made) plus a feedback correction driven only by how far the goal has
 * moved since the plan perceived it (`humanArmObservationMoved`),
 * mapped onto the arm by differential inverse kinematics and moved no faster
 * than the plan's own pace leaves it room for.
 */

/**
 * The arm of a planned carry that follows its goal.
 *
 * The correction is zero at `start`; on the reach the goal's motion counts by
 * the share of the reach made. On the frame grid from there, each frame takes
 * one damped least-squares step (`solveHumanArmDifferentialStep`) on the
 * contact's Jacobian at the corrected arm, toward the goal's motion since the
 * plan (`moved`) less the contact's motion the correction has already made,
 * so a goal that has not moved leaves the correction exactly zero and the arm
 * exactly the plan. The step is shortened to keep the elbow, the wrist and
 * the fingertip within the faster of the plan's own pace (its fastest probe's
 * travel over a frame of the span, the law's own timed arm) and the goal's
 * fastest travel over a frame so far, beyond the plan's own travel that
 * frame, and halved while it would take the arm deeper past the tangle
 * audit's skin than it is. After `relax` the correction returns to zero
 * within the same bound, so the return rejoins the plan. Between grid frames
 * the correction is interpolated, so the arm is a function of time: the grid
 * is filled from `start` once, in order, when the follower is made, which
 * its arm makes once the performance is placed
 * (`IAutoMovieMotionHumanPrimitive.ready`).
 * Parameter body: The body.
 * Parameter carry: The arm.
 * Parameter span: The span's instants.
 * Parameter trajectory: The planned arm.
 * Parameter before: The posture so far at any time.
 * Returns: The arm at a time.
 */
export function prepareHumanArmFollowFollower(
  body: IAutoMovieMotionHumanBody,
  carry: IAutoMovieMotionHumanArmPlanned.IPlanned,
  span: IAutoMovieMotionHumanArmPlanned.ISpan,
  trajectory: IAutoMovieMotionHumanArmTrajectory.Trajectory,
  before: IAutoMovieMotionHumanPrimitive.Reader,
): (t: number) => IAutoMovieMotionHumanArmClearance.IArm {
  // Without a separate perception both goals are the same read of one
  // pose. Their difference and the initial correction are identically zero.
  const perceived: typeof carry.perceived = carry.perceived;
  if (perceived === undefined || perceived === carry.goal) return trajectory;
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup =
    prepareHumanArmSetup(body, carry.side);
  const { start, end }: IAutoMovieMotionHumanArmPlanned.ISpan = span;
  const encode: ReturnType<typeof prepareEncodeHumanArm> =
    prepareEncodeHumanArm(setup);
  const decode: ReturnType<typeof prepareDecodeHumanArm> =
    prepareDecodeHumanArm(setup);
  const frame: ReturnType<typeof prepareFrame> = prepareFrame(
    body,
    carry,
    span,
    trajectory,
    before,
    setup,
    encode,
  );
  // The correction runs from the reach's start: a shot corrects toward the
  // moving person all the way in, as visually guided reaching does
  // (Brenner and Smeets 1997), not only once the hand is on the hold.
  const frames: IFrame[] = [
    {
      time: start,
      correction: ZERO,
      settled: false,
      pace: undefined,
      tracked: 0,
      aimed: undefined,
      planned: undefined,
    },
  ];
  let previous: IFrame = frames[0]!;
  for (let j: number = 1; start + j * STEP <= end; ++j) {
    const made: IFrame = frame(start + j * STEP, previous);
    // Keep only the final zero knot before the first correction. Its
    // original time anchors interpolation without shifting the sample clock.
    if (frames.length === 1 && still(made.correction)) frames[0] = made;
    else frames.push(made);
    if (made.settled) break;
    previous = made;
  }
  if (frames.length === 1) return trajectory;
  const onset: number = frames[0]!.time;
  const last: number = frames.length - 1;
  const { time, settled, correction }: IFrame = frames[last]!;
  const held: readonly number[] = settled ? ZERO : correction;
  return (t: number): IAutoMovieMotionHumanArmClearance.IArm => {
    if (t <= onset) return trajectory(t);
    const corrected: readonly number[] =
      t >= time ? held : interpolated(frames, last, onset, t);
    return still(corrected)
      ? trajectory(t)
      : decode(add(encode(trajectory(t)), corrected));
  };
}

/**
 * The correction between two grid frames.
 */
function interpolated(
  frames: readonly IFrame[],
  last: number,
  start: number,
  t: number,
): number[] {
  const j: number = Math.min(last - 1, Math.floor((t - start) / STEP));
  const u: number = (t - frames[j]!.time) / STEP;
  const next: readonly number[] = frames[j + 1]!.correction;
  return frames[j]!.correction.map(
    (v: number, i: number): number => v + (next[i]! - v) * u,
  );
}

/**
 * One grid frame's correction, at its time and the frame before it.
 */
function prepareFrame(
  body: IAutoMovieMotionHumanBody,
  carry: IAutoMovieMotionHumanArmPlanned.IPlanned,
  span: IAutoMovieMotionHumanArmPlanned.ISpan,
  trajectory: IAutoMovieMotionHumanArmTrajectory.Trajectory,
  before: IAutoMovieMotionHumanPrimitive.Reader,
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
  encode: ReturnType<typeof prepareEncodeHumanArm>,
): (t: number, previous: IFrame) => IFrame {
  const { start, ready, relax, end }: IAutoMovieMotionHumanArmPlanned.ISpan =
    span;
  const contextOf: (problem: IHumanArmTrajectoryContextProblem, previous?: IHumanArmTrajectoryModelContext) => IHumanArmTrajectoryModelContext =
    prepareHumanArmTrajectoryContext(body, [carry.side]);
  const moved: ReturnType<typeof prepareHumanArmObservationMoved> =
    prepareHumanArmObservationMoved(body, carry);
  const travel: ReturnType<typeof prepareTravel> = prepareTravel(setup);
  const place: ReturnType<typeof preparePlaceHumanArm> = preparePlaceHumanArm(
    setup,
    false,
  );
  const progress: (t: number) => number = prepareMotionIntervalProgress(
    start,
    ready,
  );
  const project: IAutoMovieMotionHumanPosture.Projection = body.projection;
  // The planned arm in the optimiser's coordinates.
  function planned(t: number): number[] {
    return encode(trajectory(t));
  }
  // The plan's own pace: its fastest probe's travel over a frame of the
  // span, read once, on the base of the first frame that steps; the
  // correction keeps within it.
  function paceOver(frame: IAutoMovieMotionHumanArmGeometry.IFrame): number {
    let most: number = 0;
    let last: number[] = planned(start);
    for (let t: number = start + STEP; t < end + STEP / 2; t += STEP) {
      const next: number[] = planned(Math.min(t, end));
      most = Math.max(most, travel(frame, last, next));
      last = next;
    }
    return most;
  }
  return (t: number, previousFrame: IFrame): IFrame => {
    const previous: readonly number[] = previousFrame.correction;

    // After release the correction decays to zero and stays there.
    if (t >= relax && still(previous))
      return {
        ...previousFrame,
        time: t,
        correction: ZERO,
        settled: true,
        planned: undefined,
      };
    const posture: IAutoMovieMotionHumanPosture = before(t, undefined, project);
    const read: IHumanArmObservationMoved | undefined =
      t < relax ? moved(posture, t, project) : undefined;
    if (
      read !== undefined &&
      still(previous) &&
      AutoMovieEngineVector3.length(read.error) === 0
    )
      return {
        ...previousFrame,
        time: t,
        correction: ZERO,
        settled: false,
        aimed: { x: 0, y: 0, z: 0 },
        planned: undefined,
      };
    const here: number[] = planned(t);
    const there: readonly number[] =
      previousFrame.planned ?? planned(previousFrame.time);
    const context: IHumanArmTrajectoryModelContext = contextOf({
      body,
      times: [t],
      bases: [read?.base ?? moved(posture, relax, project).base],
      arms: [{ side: carry.side, rest: carry.rest, sites: [undefined] }],
    });
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame =
      context.frames[0]![0]!;
    const placed: ReturnType<ReturnType<typeof preparePlaceHumanArm>> =
      place(frame);
    const invalid = prepareHumanArmTrajectoryInvalid(context)(0).hold;
    const current: number[] = add(here, previous);
    // The goal's fastest travel over a frame so far, and the motion it asks
    // of the correction at this one.
    let tracked: number = previousFrame.tracked;
    let aimed: IAutoMovieVector3 | undefined = previousFrame.aimed;

    // The step: toward the goal's motion on the hold, back to the plan after it.
    let step: number[];
    if (read === undefined) step = previous.map((v: number): number => -v);
    else {
      const made: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        contact(placed(current), read.contact),
        contact(placed(here), read.contact),
      );
      // On the reach the goal's motion counts by the ratio of the reach made,
      // the carry's own weight, so the correction starts from zero with the
      // reach and is the whole motion by the hold.
      const target: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        read.error,
        t >= ready ? 1 : progress(t),
      );
      step = prepareSolveHumanArmDifferentialStep(setup, read.contact)(frame)(
        current,
        AutoMovieEngineVector3.subtract(target, made),
      );
      // The goal's own travel over this frame, not what is left to close:
      // a lag the steps leave would otherwise raise its own speed limit.
      if (aimed !== undefined)
        tracked = Math.max(
          tracked,
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(target, aimed),
          ),
        );
      aimed = target;
    }
    const pace: number = previousFrame.pace ?? paceOver(frame);
    // The correction moves no faster in a frame than the person it follows
    // moved in their fastest frame so far, so it keeps the person's pace as
    // a hand's online correction toward a moving target does (Brenner and
    // Smeets 1997, J Mot Behav 29:297), or than the plan's own pace where
    // that is faster; it releases after the hold at the same bound. Both
    // are limits of the follower, never the distance still to close, as an
    // online trajectory generator is given its limits beside the current
    // and target states (Ruckig 14c9814, `include/ruckig/input_parameter.hpp`
    // lines 87-93), so a lag is closed over frames, not in one.
    const room: number = Math.max(
      0,
      Math.max(pace, tracked) - travel(frame, add(there, previous), current),
    );
    const extra: number = travel(frame, current, add(current, step));
    if (extra > room)
      step = step.map((v: number): number => (v * room) / extra);

    // Never deeper past the audit's skin than the arm already is.
    function depth(q: readonly number[]): number {
      return invalid([q]).value;
    }
    const limit: number = Math.max(
      HUMAN_ARM_TRAJECTORY_TOLERANCE,
      depth(current),
    );
    // Halvings below the model's tolerance (the depth it is compared at)
    // change no reading: a step moves a probe at most the pace a frame.
    const halvings: number = Math.max(
      0,
      Math.ceil(
        Math.log2(
          (Math.max(pace, tracked) * 1000) /
            HUMAN_ARM_TRAJECTORY_TOLERANCE,
        ),
      ),
    );
    // Each trial step's depth is read once: the reading that ends the
    // halvings is the one the final test reads.
    let reached: number = depth(add(current, step));
    for (let k: number = 0; k < halvings && reached > limit; ++k) {
      step = step.map((v: number): number => v / 2);
      reached = depth(add(current, step));
    }
    const corrected: number[] =
      reached > limit ? add(previous, ZERO) : add(previous, step);
    return {
      time: t,
      correction: corrected,
      settled:
        t >= relax &&
        corrected.every((v: number): boolean => Math.abs(v) < 1e-9),
      pace,
      tracked,
      aimed,
      planned: here,
    };
  };
}

/**
 * The fastest probe's travel between two configurations on one frame.
 */
function prepareTravel(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
): (
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  a: readonly number[],
  b: readonly number[],
) => number {
  const place: ReturnType<typeof preparePlaceHumanArm> = preparePlaceHumanArm(
    setup,
    false,
  );
  return (
    frame: IAutoMovieMotionHumanArmGeometry.IFrame,
    a: readonly number[],
    b: readonly number[],
  ): number => {
    const at: ReturnType<ReturnType<typeof preparePlaceHumanArm>> =
      place(frame);
    const p: IAutoMovieMotionHumanArmGeometry.IPlaced = at(a);
    const q: IAutoMovieMotionHumanArmGeometry.IPlaced = at(b);
    let most: number = 0;
    for (const i of PROBES)
      most = Math.max(
        most,
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(p.probes[i]![0], q.probes[i]![0]),
        ),
      );
    return most;
  };
}

/**
 * The place of a contact in a placed arm's hand.
 */
function contact(
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  offset: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    placed.wrist,
    AutoMovieEngineQuaternion.rotateVector(placed.hand, offset),
  );
}

/**
 * The sum of two configurations.
 */
function add(a: readonly number[], b: readonly number[]): number[] {
  return a.map((v: number, i: number): number => v + b[i]!);
}

/**
 * Whether a correction is exactly zero.
 */
function still(c: readonly number[]): boolean {
  return c.every((v: number): boolean => v === 0);
}

/**
 * One grid frame of the correction.
 */
interface IFrame {
  /**
   * Its time, seconds.
   */
  time: number;

  /**
   * The correction there.
   */
  correction: readonly number[];

  /**
   * Whether the correction has returned to zero for good.
   */
  settled: boolean;

  /**
   * The plan's own fastest probe travel over a frame, metres, once a frame has
   * stepped.
   */
  pace: number | undefined;

  /**
   * The goal's fastest travel over a frame so far, metres.
   */
  tracked: number;

  /**
   * The motion the goal asked of the correction, once it asked one.
   */
  aimed: IAutoMovieVector3 | undefined;

  /**
   * The planned arm there, where the frame read it.
   */
  planned: readonly number[] | undefined;
}

/**
 * No correction.
 */
const ZERO: readonly number[] = new Array<number>(HUMAN_ARM_DIMENSIONS).fill(0);

/**
 * The probes whose travel is bounded.
 */
const PROBES: readonly number[] = [
  HUMAN_ARM_ELBOW_PROBE,
  HUMAN_ARM_WRIST_PROBE,
  HUMAN_ARM_TIP_PROBE,
];

/**
 * The correction's grid, seconds: the frame grid the planner's hold is sampled
 * on (`AutoMovieMotionHumanArmTrajectory.STEP`).
 */
const STEP: number = HUMAN_ARM_PLANNED_STEP;
