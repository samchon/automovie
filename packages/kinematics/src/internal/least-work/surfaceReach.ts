import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedFrame, IAutoMovieResolvedFrameFixed, IAutoMovieResolvedStaging } from "@automovie/interface";

import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";
import { anchorFrame } from "../motion-measuring/anchorFrame";
import { pointSurface } from "../motion-measuring/pointSurface";

/**
 * Greatest distance of a surface from the origin of the frame that names it, metres, or
 * `null` when it is not known.
 */
export function surfaceReach({ bodies }: IAutoMovieResolvedStaging, frame: IAutoMovieResolvedFrame): number | null {
  const fixed: IAutoMovieResolvedFrameFixed | null = anchorFrame(frame);
  const surface: ISurfacePoints | null = fixed === null || fixed.body < 0 ? null : pointSurface(bodies[fixed.body]!.rig, fixed);
  return surface && Math.max(...surface.points.map(AutoMovieGeometryVector3.length)) + surface.radius + (surface.disc?.radius ?? 0);
}
