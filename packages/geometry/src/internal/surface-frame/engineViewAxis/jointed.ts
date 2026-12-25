import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieAxisDirection } from "../../../geometry/curve/IAutoMovieAxisDirection";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import { AutoMovieGeometryAxisDirection } from "../../../geometry/primitive/AutoMovieGeometryAxisDirection";
import type { IAutoMovieViewJointedPath } from "../../../geometry/solid/IAutoMovieViewJointedPath";
import { AutoMovieGeometryViewJointedPath } from "../../../geometry/surface/AutoMovieGeometryViewJointedPath";
import { hypotBinary64 } from "../../binary64/binary64Operations";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";

/**
 * Jointed axis: straight segments turning at each interior centre.
 *
 * Each turn runs about the segments' common normal by a quintic smoothstep.
 */
export function jointed(
  centres: readonly AutoMovieVector3Tuple[],
  halves: readonly number[],
  up: AutoMovieVector3Tuple,
): IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> {
  const path: IAutoMovieResult<IAutoMovieViewJointedPath.IPath, IAutoMovieGeometryError, null> =
    AutoMovieGeometryViewJointedPath.prepare(centres, halves);
  if (!path.success) return path;
  const { directions, turns }: IAutoMovieViewJointedPath.IPath = path.value;
  const upNorm: number = hypotBinary64(up[0], up[1], up[2]);
  if (!Number.isFinite(upNorm) || upNorm <= 0)
    return refuseGeometry("surface", "up is not a nonzero direction");
  const projected: IAutoMovieAxisDirection.IProjection =
    AutoMovieGeometryAxisDirection.project(up, directions[0]!, upNorm);
  if (
    !Number.isFinite(projected.normalNorm) ||
    projected.normalNorm <= 1e-9 * projected.targetNorm
  )
    return refuseGeometry("surface", `up relative normal projection ${projected.normalNorm / projected.targetNorm} must exceed 1e-9 for direction conditioning`);
  const first: AutoMovieVector3Tuple = AutoMovieGeometryAxisDirection.unit(
    projected.vector,
    projected.normalNorm,
  );

  return {
    success: true,
    value: AutoMovieGeometryViewJointedPath.create(
      centres[0]!,
      directions[0]!,
      first,
      turns,
    ),
  };
}
