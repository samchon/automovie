import {
  type AutoMovieGeometryCordCourseOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Read a course by the way along it, metres from its first corner.
 *
 * Its bend is the greatest one of its corners: the turn there by the length of course that belongs
 * to the corner, as on the circle that touches both sides.
 */
export function cordWay(
  { corners, closed }: Pick<AutoMovieGeometryCordCourseOperations.ICordCourse, "corners" | "closed">,
): ICordWay {
  const sides: readonly ISide[] = corners.slice(closed ? 0 : 1).map((corner, index): ISide => {
    const [from, to] = closed
      ? [corner, corners[(index + 1) % corners.length]!]
      : [corners[index]!, corner];
    return { index, from, to, length: AutoMovieGeometryVector3.distance(from, to) };
  }).filter(({ length }) => length > 0);
  const starts: number[] = [0];
  for (const { length } of sides) starts.push(starts[starts.length - 1]! + length);
  const whole: number = starts[sides.length]!;
  let bend: number = 0;
  for (const [index, side] of sides.entries()) {
    const next: ISide | undefined = sides[closed ? (index + 1) % sides.length : index + 1];
    if (next === undefined) continue;
    const [one, other] = [side, next].map(({ from, to, length }) =>
      AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(to, from), 1 / length));
    // Half the turn t between two unit directions has the tangent |b - a| / |b + a|.
    const half: number = AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(other!, one!)) /
      AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.add(other!, one!));
    bend = Math.max(bend, (4 * half) / (side.length + next.length));
  }
  /** The number of the side on which a way lies. */
  const on = (way: number): number => {
    const next: number = starts.findIndex((start) => start > way);
    return next === -1 ? sides.length - 1 : Math.max(0, next - 1);
  };
  return {
    length: whole,
    bend,
    side: (way): number => sides[on(way)]!.index,
    at: (way): IAutoMovieVector3 => {
      const index: number = on(way);
      const { from, to, length }: ISide = sides[index]!;
      return AutoMovieGeometryVector3.addScaled(
        from,
        AutoMovieGeometryVector3.subtract(to, from),
        Math.min(1, (way - starts[index]!) / length),
      );
    },
    nearest: (place): number => {
      let best: number = 0;
      let least: number = Infinity;
      for (const [index, { from, to, length }] of sides.entries()) {
        const along: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(to, from);
        const share: number = Math.min(1, Math.max(0, AutoMovieGeometryVector3.dot(
          AutoMovieGeometryVector3.subtract(place, from),
          along,
        ) / (length * length)));
        const far: number = AutoMovieGeometryVector3.distance(
          place,
          AutoMovieGeometryVector3.addScaled(from, along, share),
        );
        if (far >= least) continue;
        least = far;
        best = starts[index]! + share * length;
      }
      return best;
    },
  };
}

/** A course read by the way along it. */
interface ICordWay {
  /** Metres from its begin to its end, once round where it is closed. */
  readonly length: number;

  /** Greatest curvature for each metre. */
  readonly bend: number;

  /** Number of the corner after which the straight piece at a way begins. */
  readonly side: (way: number) => number;

  /** The place at a way. */
  readonly at: (way: number) => IAutoMovieVector3;

  /** The way at which the course is nearest to a place. */
  readonly nearest: (place: IAutoMovieVector3) => number;
}

/** A straight piece of the course. */
interface ISide {
  readonly index: number;
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
  readonly length: number;
}
