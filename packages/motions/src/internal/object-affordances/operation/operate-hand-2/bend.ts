import {
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareHumanTrunkPoseShoulder } from "../../../trunk-pose/prepareHumanTrunkPoseShoulder";
import type { Bend as OperateHandBend } from "../operate-hand/Bend";
import { FINEST as OPERATE_HAND_FINEST } from "../operate-hand/FINEST";
import type { IArmFrame } from "../operate-hand/IArmFrame";
import type { IKnot as IOperateHandKnot } from "../operate-hand/IKnot";
import type { IKnotSegment as IOperateHandKnotSegment } from "../operate-hand/IKnotSegment";
import { armFrame } from "../operate-hand/armFrame";

/**
 * A stroke's default elbow hint, prepared at its knots and sampled between
 * them. Each knot runs the default elbow ranking once
 * (`AutoMovieMotionHumanBend.solve`, the least-strain legal elbow
 * `AutoMovieMotionHumanBend.solve` sweeps for) on the entry posture, the
 * wrist and hand turn the stroke asks at that progress. Its place is kept in
 * the arm's own frame: along the line from the shoulder to the wrist, toward
 * the world's down square to that line, and across both, so a sample
 * rebuilds it from its own shoulder (the trunk's closed form,
 * `prepareHumanTrunkPoseShoulder`) and wrist, following a lean or
 * a moving part without a sweep. The knots are the stroke's ends, and between
 * two knots the middle is solved and added only where the hint carried
 * linearly there misses the solved one by more than the arm planner's
 * tolerance (`HUMAN_ARM_TRAJECTORY_TOLERANCE`; AutoKnots, Vitenti et al.
 * 2024), down to `FINEST`, as `AutoMovieMotionHumanBend.track` keeps an
 * arm's elbow at knots in place of one cold solve per evaluated second.
 * Parameter context: The operation's context.
 * Parameter side: The hand.
 * Parameter at: The wrist and the hand's turn on the entry posture at a
 * progress.
 * Returns: The hint at a sample, world metres.
 */
export function bend(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  at: (
    ratio: number,
  ) => IAutoMovieResult<IAutoMovieMotionHumanHand.IWrist, IAutoMovieMotionError, null>,
): IAutoMovieResult<OperateHandBend, IAutoMovieMotionError, null> {
  const body: IAutoMovieMotionHumanBody = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const tolerance: number = HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;
  const shoulderOf: ReturnType<typeof prepareHumanTrunkPoseShoulder> =
    prepareHumanTrunkPoseShoulder(body, side);
  const solve: AutoMovieMotionHumanBend.PresetReader =
    AutoMovieMotionHumanBend.prepareSolve({
      body,
      side,
      fallback: "hang",
    });
  // Every refinement knot belongs to the same entry trunk. Keep its
  // shoulder only during planning. A displayed trunk can move independently.
  const shoulder: IAutoMovieVector3 = shoulderOf(entry);
  function local(
    root: IAutoMovieVector3,
    wrist: IAutoMovieVector3,
    elbow: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const frame: IArmFrame = armFrame(root, wrist);
    const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      elbow,
      frame.shoulder,
    );
    return {
      x: AutoMovieCoreVector3.dot(offset, frame.along),
      y: AutoMovieCoreVector3.dot(offset, frame.down),
      z: AutoMovieCoreVector3.dot(offset, frame.across),
    };
  }
  function world(
    root: IAutoMovieVector3,
    wrist: IAutoMovieVector3,
    place: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const frame: IArmFrame = armFrame(root, wrist);
    return AutoMovieCoreVector3.add(
      frame.shoulder,
      AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.scale(frame.along, place.x),
        AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.scale(frame.down, place.y),
          AutoMovieCoreVector3.scale(frame.across, place.z),
        ),
      ),
    );
  }
  const errors: IAutoMovieMotionError[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  function solved(ratio: number): IOperateHandKnot | undefined {
    const observed: ReturnType<typeof at> = at(ratio);
    warnings.push(...(observed.warnings ?? []));
    if (!observed.success) {
      errors.push(...observed.errors);
      return undefined;
    }
    const asked: IAutoMovieMotionHumanHand.IWrist = observed.value;
    const elbow: IAutoMovieVector3 = solve({
      posture: entry,
      point: asked.point,
      rotation: asked.rotation,
    }).value;
    return {
      ratio,
      wrist: asked.point,
      elbow,
      place: local(shoulder, asked.point, elbow),
    };
  }
  const start: IOperateHandKnot | undefined = solved(0);
  const end: IOperateHandKnot | undefined = solved(1);
  if (start === undefined || end === undefined)
    return { success: false, value: null, errors, warnings };
  const knots: IOperateHandKnot[] = [start, end];
  function refine(
    a: IOperateHandKnot,
    b: IOperateHandKnot,
  ): IOperateHandKnot[] {
    if (b.ratio - a.ratio <= OPERATE_HAND_FINEST) return [];
    const middle: IOperateHandKnot | undefined = solved(
      (a.ratio + b.ratio) / 2,
    );
    if (middle === undefined) return [];
    const carried: IAutoMovieVector3 = world(
      shoulder,
      middle.wrist,
      AutoMovieCoreVector3.prepareLerp(a.place, b.place)(0.5),
    );
    if (AutoMovieCoreVector3.distance(carried, middle.elbow) <= tolerance)
      return [];
    return [...refine(a, middle), middle, ...refine(middle, b)];
  }
  knots.splice(1, 0, ...refine(knots[0]!, knots[1]!));
  if (errors.length > 0)
    return { success: false, value: null, errors, warnings };
  // One record per segment between two knots: its ratios and the place the
  // elbow takes along it.
  const segments: IOperateHandKnotSegment[] = knots.slice(0, -1).map(
    (a: IOperateHandKnot, k: number): IOperateHandKnotSegment => {
      const b: IOperateHandKnot = knots[k + 1]!;
      return {
        start: a.ratio,
        end: b.ratio,
        place: AutoMovieCoreVector3.prepareLerp(a.place, b.place),
      };
    },
  );
  const after: ReturnType<
    typeof AutoMovieCoreKeyframeSearch.prepareFirstAfter
  > = AutoMovieCoreKeyframeSearch.prepareFirstAfter(
    segments.length,
    (index: number): number => segments[index]!.start,
  );
  const value: OperateHandBend = (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    wrist: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const p: number = Math.min(1, Math.max(0, ratio));
    // At a knot two segments share, the later holds.
    const k: number = Math.min(segments.length - 1, Math.max(0, after(p) - 1));
    const segment: IOperateHandKnotSegment = segments[k]!;
    const u: number =
      segment.end > segment.start
        ? (p - segment.start) / (segment.end - segment.start)
        : 0;
    return world(shoulderOf(posture), wrist, segment.place(u));
  };
  return {
    success: true,
    value,
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}
