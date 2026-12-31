import type { AutoMovieVector3Tuple, IAutoMovieVector3 } from "@automovie/interface";

import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapCurvature } from "./ISurfaceGapCurvature";
import { boundCylinderCurvature } from "./boundCylinderCurvature";
import { boundPolytopeCurvature } from "./boundPolytopeCurvature";

/**
 * List the features of a convex solid that can be the nearest along a way, with how it is curved there.
 *
 * The way is straight, or lies beside a straight one as for `boundSurfaceGapTurn`. The answer then holds for every
 * curve through such places. Each feature has the shares outside of which it is certainly not the nearest, and those
 * between which it certainly is. So one feature gives way to the next no earlier than the next can begin
 * and no later than the first can end.
 *
 * A curve beside the way can come to a feature several times within its shares. At each share one of the features
 * that hold it is the nearest.
 *
 * Box, sphere, capsule, cylinder and convex hull are covered, and one part of points with the same forms.
 *
 * @param from Centre of the ball at the begin, in the frame that places the solid.
 * @param to Centre at the end of the way.
 * @param beside Metres by which the centre lies beside the straight way at any share, at most.
 * @returns The features by the share at which they can begin, then by the one at which they end. `null` where nothing is proved: for
 *   triangles, several parts, a disc along another line than its axis, a way without a limit beside it, and where
 *   the centre can come to the solid less the radius around it.
 */
export function boundSurfaceGapCurvature(
  { cores }: ISurfaceGapBody,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  beside: number = 0,
): readonly ISurfaceGapCurvature[] | null {
  if (cores?.length !== 1 || beside === Infinity) return null;
  const core: ISeparationCore = cores[0]!;
  if (core.radius < 0) return null;
  // The corners before the translation keep what a far place would round away.
  const local: Float64Array | undefined = core.corners ?? core.offsets;
  const origin: ArrayLike<number> = local ? core.origin ?? core.centre : [0, 0, 0];
  const corners: Float64Array = local ?? core.vertices;
  const carry = ({ x, y, z }: IAutoMovieVector3): AutoMovieVector3Tuple => [x - origin[0]!, y - origin[1]!, z - origin[2]!];
  const bound = core.disc ? boundCylinderCurvature : boundPolytopeCurvature;
  const curvatures: readonly ISurfaceGapCurvature[] | null = bound(core, corners, carry(from), carry(to), beside);
  return curvatures && [...curvatures].sort((a, b) => a.from - b.from || a.to - b.to);
}
