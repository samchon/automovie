import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { ICordCourse } from "./ICordCourse";
import type { ICordWay } from "./ICordWay";

/**
 * Parameterize a 3D polyline by arc length from its first corner, computing its maximum
 * discrete vertex curvature and closest-point arc-length projection.
 *
 * At each corner joining adjacent segments of lengths `L1` and `L2` with unit tangents `a`
 * and `b`, half the turning angle has tangent `|b - a| / |b + a|`, giving the discrete
 * inscribed-circle curvature `4 * (|b - a| / |b + a|) / (L1 + L2)`.
 */
export function cordWay(
  { corners, closed }: Pick<ICordCourse, "corners" | "closed">,
): ICordWay {
  const sides: readonly ISide[] = corners
    .slice(closed ? 0 : 1)
    .map((corner: IAutoMovieVector3, index: number): ISide => {
      const from: IAutoMovieVector3 = closed ? corner : corners[index]!;
      const to: IAutoMovieVector3 = closed
        ? corners[(index + 1) % corners.length]!
        : corner;
      return {
        index,
        from,
        to,
        length: AutoMovieGeometryVector3.distance(from, to),
      };
    })
    .filter(({ length }: ISide): boolean => length > 0);
  const starts: number[] = [0];
  for (const { length } of sides)
    starts.push(starts[starts.length - 1]! + length);
  const whole: number = starts[sides.length]!;
  let bend: number = 0;
  for (const [index, side] of sides.entries()) {
    const next: ISide | undefined =
      sides[closed ? (index + 1) % sides.length : index + 1];
    if (next === undefined) continue;
    const one: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.subtract(side.to, side.from),
      1 / side.length,
    );
    const other: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.subtract(next.to, next.from),
      1 / next.length,
    );
    const half: number =
      AutoMovieGeometryVector3.length(
        AutoMovieGeometryVector3.subtract(other, one),
      ) /
      AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.add(other, one));
    bend = Math.max(bend, (4 * half) / (side.length + next.length));
  }
  const on = (way: number): number => {
    const next: number = starts.findIndex(
      (start: number): boolean => start > way,
    );
    return next === -1 ? sides.length - 1 : Math.max(0, next - 1);
  };
  return {
    length: whole,
    bend,
    side: (way: number): number => sides[on(way)]!.index,
    at: (way: number): IAutoMovieVector3 => {
      const index: number = on(way);
      const { from, to, length }: ISide = sides[index]!;
      return AutoMovieGeometryVector3.addScaled(
        from,
        AutoMovieGeometryVector3.subtract(to, from),
        Math.min(1, (way - starts[index]!) / length),
      );
    },
    nearest: (place: IAutoMovieVector3): number => {
      let best: number = 0;
      let least: number = Infinity;
      for (const [index, { from, to, length }] of sides.entries()) {
        const along: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
          to,
          from,
        );
        const share: number = Math.min(
          1,
          Math.max(
            0,
            AutoMovieGeometryVector3.dot(
              AutoMovieGeometryVector3.subtract(place, from),
              along,
            ) /
              (length * length),
          ),
        );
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

interface ISide {
  readonly index: number;
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
  readonly length: number;
}
