import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { IGoal } from "./IGoal";
import type { ILink } from "./ILink";
import type { IReacher } from "./IReacher";
import type { ISegment } from "./ISegment";

export function prepareReacher(
  links: readonly ILink[],
  segments: readonly ISegment[],
): IReacher {
  const last: number = links.length - 1;
  const tipOffset: ISegment["offset"] = segments[last]!.offset;
  function tipPoint(frame: IAutoMovieRigidTransform): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      frame.position,
      tipOffset(frame.rotation),
    );
  }
  function frames(
    goal: IGoal,
    rotations: readonly IAutoMovieQuaternion[],
  ): IAutoMovieRigidTransform[] {
    const out: IAutoMovieRigidTransform[] = [];
    let frame: IAutoMovieRigidTransform = goal.parent;
    for (let i: number = 0; i < links.length; ++i) {
      frame = links[i]!.child(frame, rotations[i]!);
      out.push(frame);
    }
    return out;
  }
  function miss(
    goal: IGoal,
    rotations: readonly IAutoMovieQuaternion[],
  ): number {
    return AutoMovieEngineVector3.distance(
      tipPoint(frames(goal, rotations)[last]!),
      goal.target,
    );
  }
  return {
    links,
    segments,
    total: segments.reduce((sum, segment): number => sum + segment.length, 0),
    tipOffset,
    tipPoint,
    frames,
    joints: (
      placed: readonly IAutoMovieRigidTransform[],
    ): IAutoMovieVector3[] => [
      ...placed.map(
        (frame: IAutoMovieRigidTransform): IAutoMovieVector3 => frame.position,
      ),
      tipPoint(placed[last]!),
    ],
    turn: (
      goal: IGoal,
      rotations: readonly IAutoMovieQuaternion[],
      rotation: IAutoMovieQuaternion,
    ): number =>
      (AutoMovieEngineQuaternion.angle(
        frames(goal, rotations)[last]!.rotation,
        AutoMovieEngineQuaternion.normalize(rotation),
      ) *
        180) /
      Math.PI,
    unchanged: (
      goal: IGoal,
      rotations: IAutoMovieQuaternion[],
    ): IAutoMovieMotionChain.IReachResult => ({
      rotations,
      residual: miss(goal, rotations),
    }),
  };
}
