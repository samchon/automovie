import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedFrame, IAutoMovieResolvedStaging, IAutoMovieRigSurface } from "@automovie/interface";

/**
 * Greatest distance of a site's surface from its origin, metres, or `null` when it is not
 * known.
 */
export function surfaceReach({ bodies }: IAutoMovieResolvedStaging, frame: IAutoMovieResolvedFrame): number | null {
  if (frame.type !== "fixed" || frame.site < 0) return null;
  const surface: IAutoMovieRigSurface = bodies[frame.body]!.rig.rig.sites![frame.site]!.surface;
  if (surface.type === "point") return 0;
  if (surface.type === "line") return Math.max(...surface.points.map(AutoMovieGeometryVector3.length)) + surface.radius;
  if (surface.type === "patch") return Math.max(...surface.outline.map(({ x, z }): number => Math.hypot(x, z)));
  return null;
}
