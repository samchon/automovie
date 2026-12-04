import type { AutoMovieEnginePhysicsGjkTypes } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { HumanArmTrajectoryHalfStep } from "../../../posture/internal/HumanArmTrajectoryHalfStep";
import type {
  IHumanArmTrajectoryLinksStep,
} from "../kinematics/IHumanArmTrajectoryLinksStep";

/*
 * Each of a part's solids cast over frames of an interval: the convex hull of
 * its places at those frames, each carried into a shape's frame at the
 * interval's first waypoint (`HumanArmTrajectoryHalfStep.prepareCarry`): the cast
 * hull of trajopt, the convex hull of consecutive poses (Schulman et al.
 * 2014, section IV-B), over the whole interval or over one frame step of it.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Parameter k: The interval's first waypoint, whose frame of the shape the places
 * are carried into.
 * Parameter part: The part.
 * Parameter frames: The waypoints of the frames cast over, in order.
 * Parameter shape: The shape, by its index in the frame at `k`.
 * Returns: The reader of the casts, one per solid the part has at the first
 * frame, at the arm's solids at those frames, in order.
 */
export function castHumanArmLink(
  carries: readonly ReturnType<typeof HumanArmTrajectoryHalfStep.prepareCarry>[],
  steps: readonly IHumanArmTrajectoryLinksStep[],
  part: number,
  from: number,
  through: number,
): AutoMovieEnginePhysicsGjkTypes.ISolid[] {
  const first: readonly AutoMovieEnginePhysicsGjkTypes.ISolid[] =
    steps[from]?.solids[part] ?? [];
  return first.map(
    (
      _: AutoMovieEnginePhysicsGjkTypes.ISolid,
      i: number,
    ): AutoMovieEnginePhysicsGjkTypes.ISolid => {
      const points: IAutoMovieVector3[] = [];
      let radius: number = 0;
      for (let j: number = from; j <= through; ++j) {
        const at: AutoMovieEnginePhysicsGjkTypes.ISolid | undefined =
          steps[j]!.solids[part]?.[i];
        if (at === undefined) continue;
        radius = Math.max(radius, at.radius);
        for (const p of at.points) points.push(carries[j]!(p).point);
      }
      return { points, radius };
    },
  );
}
