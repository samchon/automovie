import { AutoMovieEngineVector3 } from "@automovie/engine";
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
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(center, root);
  const d: number = AutoMovieEngineVector3.length(line);
  if (!(d > 0) || d > radius + length || d < Math.abs(radius - length))
    return null;
  const u: IAutoMovieVector3 = AutoMovieEngineVector3.scale(line, 1 / d);
  const along: number = (d * d + radius * radius - length * length) / (2 * d);
  const ring: number = Math.sqrt(Math.max(0, radius * radius - along * along));
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    root,
    u,
    along,
  );
  const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    toward,
    centre,
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    off,
    AutoMovieEngineVector3.scale(u, AutoMovieEngineVector3.dot(off, u)),
  );
  const size: number = AutoMovieEngineVector3.length(across);
  if (!(size > 0)) return null;
  return AutoMovieEngineVector3.addScaled(centre, across, ring / size);
}
