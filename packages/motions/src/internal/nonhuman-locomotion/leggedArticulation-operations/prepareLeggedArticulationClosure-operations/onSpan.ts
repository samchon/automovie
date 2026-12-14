import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The point at `length` from `center` and `radius` from `root` nearest
 * `toward`: the two spheres' circle, toward the given point. None when the
 * spheres do not meet.
 */
export function onSpan(
  root: IAutoMovieVector3,
  center: IAutoMovieVector3,
  toward: IAutoMovieVector3,
  length: number,
  radius: number,
): IAutoMovieVector3 | null {
  const line: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(center, root);
  const d: number = AutoMovieCoreVector3.length(line);
  if (d === 0 || d > radius + length || d < Math.abs(radius - length))
    return null;
  const u: IAutoMovieVector3 = AutoMovieCoreVector3.scale(line, 1 / d);
  const along: number = (d * d + radius * radius - length * length) / (2 * d);
  const ring: number = Math.sqrt(Math.max(0, radius * radius - along * along));
  const centre: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    root,
    u,
    along,
  );
  const off: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    toward,
    centre,
  );
  const across: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    off,
    AutoMovieCoreVector3.scale(u, AutoMovieCoreVector3.dot(off, u)),
  );
  const size: number = AutoMovieCoreVector3.length(across);
  if (size === 0) return null;
  return AutoMovieCoreVector3.addScaled(centre, across, ring / size);
}
