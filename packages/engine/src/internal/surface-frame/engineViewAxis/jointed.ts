import type {
  AutoMovieVector3Tuple,
  IAutoMovieAxisDirection,
  IAutoMovieResult,
  IAutoMovieViewAxis,
  IAutoMovieViewJointedPath,
} from "@automovie/interface";

import { AutoMovieEngineAxisDirection } from "../../../geometry/AutoMovieEngineAxisDirection";
import { AutoMovieEngineViewJointedPath } from "../../../geometry/AutoMovieEngineViewJointedPath";

/**
 * Jointed axis: straight segments turning at each interior centre.
 *
 * Each turn runs about the segments' common normal by a quintic smoothstep.
 */
export function jointed(
  centres: readonly AutoMovieVector3Tuple[],
  halves: readonly number[],
  up: AutoMovieVector3Tuple,
): IAutoMovieResult<IAutoMovieViewAxis.IAxis> {
  const path: IAutoMovieResult<IAutoMovieViewJointedPath.IPath> =
    AutoMovieEngineViewJointedPath.prepare(centres, halves);
  if (!path.success) return path;
  const { directions, turns }: IAutoMovieViewJointedPath.IPath = path.value;
  const upNorm: number = Math.hypot(...up);
  if (upNorm <= 0)
    return { success: false, reason: "up is not a nonzero direction" };
  const projected: IAutoMovieAxisDirection.IProjection =
    AutoMovieEngineAxisDirection.project(up, directions[0]!, upNorm);
  if (projected.normalNorm <= 1e-9 * projected.targetNorm)
    return {
      success: false,
      reason: `up relative normal projection ${projected.normalNorm / projected.targetNorm} must exceed 1e-9 for direction conditioning`,
    };
  const first: AutoMovieVector3Tuple = AutoMovieEngineAxisDirection.unit(
    projected.vector,
    projected.normalNorm,
  );

  return {
    success: true,
    value: AutoMovieEngineViewJointedPath.create(
      centres[0]!,
      directions[0]!,
      first,
      turns,
    ),
  };
}
