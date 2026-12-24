import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedPose, IAutoMovieStagingResult } from "@automovie/interface";

import type { IFreed } from "./IFreed";
import type { IMassState } from "./IMassState";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { massAt } from "./massAt";
import { poseBegun } from "./poseBegun";
import { stagingFinding } from "./stagingFinding";
import { stateOfRoot } from "./stateOfRoot";

/**
 * Tell how a body goes on by itself from a second on, and what the group that has led it loses.
 *
 * It leaves with the place and both speeds that it has when that second is reached. A link without
 * a stated mass counts as whoever weighs it assumes it, and that is told.
 *
 * @returns No value when nothing tells where the body is.
 */
export function freeLoose(
  timed: ITimed,
  { pieces }: Pick<IMovement, "pieces">,
  body: number,
  second: number,
): IAutoMovieStagingResult<IFreed> {
  const { passes, staging } = timed;
  const { id, rig } = staging.bodies[body]!;
  const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose.IBody | null> = poseBegun(timed, pieces, body, second);
  if (!pose.success) return pose;
  if (pose.value === null)
    return {
      success: false,
      value: null,
      errors: [
        stagingFinding({
          kind: "missing",
          segments: ["bodies", body],
          value: id,
          expected: "A body whose place is known when it is let go",
          reason: `Nothing says where ${id} is at ${second} s, so it cannot go on by itself from there.`,
          fix: "Give it a start, or let something place it before that second.",
        }),
      ],
    };
  const mass: IAutoMovieStagingResult<IMassState> = massAt(passes, staging, { bodies: [pose.value] }, [body]);
  if (!mass.success) return mass;
  const { warnings } = passes.sweepTree({ rig, pose: pose.value, want: { mass: true } });
  return {
    success: true,
    value: {
      state: stateOfRoot(pose.value),
      taken: { mass: mass.value.mass, momentum: AutoMovieGeometryVector3.scale(mass.value.velocity, mass.value.mass), angular: mass.value.turning },
    },
    ...(warnings === undefined ? {} : { warnings: warnings.map((warning) => ({ ...warning, segments: ["bodies", body] })) }),
  };
}
