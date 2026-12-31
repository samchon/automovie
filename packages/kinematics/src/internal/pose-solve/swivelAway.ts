import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Turn about the line from the root of a two-link chain to its end that takes the bend farthest
 * from one place.
 *
 * With both ends held, the bend runs on a circle around that line. Its distance to a place is
 * greatest on the far side of the line from the place, so the angle has a closed form.
 *
 * @returns Radians about the line from `root` to `end`, or `null` where no turn takes the bend
 *   nearer or farther: the ends coincide, or the bend or the place lies on the line.
 */
export function swivelAway(
  root: IAutoMovieVector3,
  bend: IAutoMovieVector3,
  end: IAutoMovieVector3,
  from: IAutoMovieVector3,
): number | null {
  const line: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(end, root);
  const length: number = AutoMovieGeometryVector3.length(line);
  if (length === 0) return null;
  const along: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(line, 1 / length);
  const radial = (point: IAutoMovieVector3): IAutoMovieVector3 => {
    const offset: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(point, root);
    return AutoMovieGeometryVector3.subtract(
      offset,
      AutoMovieGeometryVector3.scale(along, AutoMovieGeometryVector3.dot(offset, along)),
    );
  };
  const own: IAutoMovieVector3 = radial(bend);
  const other: IAutoMovieVector3 = radial(from);
  const reach: number = AutoMovieGeometryVector3.length(own);
  if (reach <= ON_LINE * length || AutoMovieGeometryVector3.length(other) <= ON_LINE * length) return null;
  const first: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(own, 1 / reach);
  const second: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(along, first);
  return AutoMovieGeometryMath.atan2(
    -AutoMovieGeometryVector3.dot(second, other),
    -AutoMovieGeometryVector3.dot(first, other),
  );
}

/** Share of the line within which a point is taken to lie on it, far below a physical rig segment. */
const ON_LINE: number = 1e-9;
