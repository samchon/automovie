import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../../authoring/AutoMovieMotionHumanBend";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareCheckHumanReach } from "../../../reach-placement/prepareCheckHumanReach";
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
 * `AutoMovieMotionHumanReach.prepareCheck`) and wrist, following a lean or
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
  at: (ratio: number) => {
    wrist: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
  },
): OperateHandBend {
  const body: IAutoMovieMotionHumanBody = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const tolerance: number = HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;
  const limb: AutoMovieHumanLimb = `${side}Arm`;
  const reach: ReturnType<typeof prepareCheckHumanReach> =
    prepareCheckHumanReach(body, limb);
  const solve: ReturnType<typeof AutoMovieMotionHumanBend.prepareSolve> =
    AutoMovieMotionHumanBend.prepareSolve({
      body,
      side,
      fallback: "hang",
    });
  // The elbow's place in the arm's frame on a posture with a wrist.
  function local(
    posture: IAutoMovieMotionHumanPosture,
    wrist: IAutoMovieVector3,
    elbow: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const frame: IArmFrame = armFrame(reach(posture, wrist).root, wrist);
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      elbow,
      frame.shoulder,
    );
    return {
      x: AutoMovieEngineVector3.dot(offset, frame.along),
      y: AutoMovieEngineVector3.dot(offset, frame.down),
      z: AutoMovieEngineVector3.dot(offset, frame.across),
    };
  }
  function world(
    posture: IAutoMovieMotionHumanPosture,
    wrist: IAutoMovieVector3,
    place: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const frame: IArmFrame = armFrame(reach(posture, wrist).root, wrist);
    return AutoMovieEngineVector3.add(
      frame.shoulder,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(frame.along, place.x),
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(frame.down, place.y),
          AutoMovieEngineVector3.scale(frame.across, place.z),
        ),
      ),
    );
  }
  function solved(ratio: number): IOperateHandKnot {
    const asked: {
      wrist: IAutoMovieVector3;
      rotation: IAutoMovieQuaternion;
    } = at(ratio);
    const elbow: IAutoMovieVector3 = solve({
      posture: entry,
      point: asked.wrist,
      rotation: asked.rotation,
    });
    return {
      ratio,
      wrist: asked.wrist,
      elbow,
      place: local(entry, asked.wrist, elbow),
    };
  }
  const knots: IOperateHandKnot[] = [solved(0), solved(1)];
  function refine(a: IOperateHandKnot, b: IOperateHandKnot): IOperateHandKnot[] {
    if (b.ratio - a.ratio <= OPERATE_HAND_FINEST) return [];
    const middle: IOperateHandKnot = solved((a.ratio + b.ratio) / 2);
    const carried: IAutoMovieVector3 = world(
      entry,
      middle.wrist,
      AutoMovieEngineVector3.prepareLerp(a.place, b.place)(0.5),
    );
    if (AutoMovieEngineVector3.distance(carried, middle.elbow) <= tolerance)
      return [];
    return [...refine(a, middle), middle, ...refine(middle, b)];
  }
  knots.splice(1, 0, ...refine(knots[0]!, knots[1]!));
  // One record per segment between two knots: its ratios and the place the
  // elbow takes along it.
  const segments: IOperateHandKnotSegment[] = knots.slice(0, -1).map(
    (a: IOperateHandKnot, k: number): IOperateHandKnotSegment => {
      const b: IOperateHandKnot = knots[k + 1]!;
      return {
        start: a.ratio,
        end: b.ratio,
        place: AutoMovieEngineVector3.prepareLerp(a.place, b.place),
      };
    },
  );
  const after: ReturnType<
    typeof AutoMovieEngineKeyframeSearch.prepareFirstAfter
  > = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    segments.length,
    (index: number): number => segments[index]!.start,
  );
  return (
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
    return world(posture, wrist, segment.place(u));
  };
}
