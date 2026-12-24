import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";
import { anchorFrame } from "../motion-measuring/anchorFrame";
import { pointSurface } from "../motion-measuring/pointSurface";
import { prepareTouchSide } from "../surface-touch/prepareTouchSide";

/**
 * Greatest distance of a surface from the origin of the frame that names it, metres,
 * `"ground"` for a ground, which reaches any distance and never moves, or `null` when it is
 * not known.
 */
export function surfaceReach(
  { bodies }: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame,
): number | "ground" | null {
  const fixed: IAutoMovieResolvedFrameFixed | null = anchorFrame(frame);
  if (fixed === null || fixed.body < 0) return null;
  const { rig } = bodies[fixed.body]!;
  const surface: ISurfacePoints | null = pointSurface(rig, fixed);
  if (surface === null)
    return prepareTouchSide(rig, fixed)?.at === null ? "ground" : null;
  return Math.max(...surface.points.map(AutoMovieGeometryVector3.length)) +
    surface.radius +
    (surface.disc?.radius ??
    0);
}
