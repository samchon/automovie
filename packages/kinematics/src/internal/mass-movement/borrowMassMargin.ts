import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBearingReader } from "./IBearingReader";
import type { IMassLoad } from "./IMassLoad";
import type { IMassMargin } from "./IMassMargin";

/**
 * Bound the reserve of a load with everything near it by one question.
 *
 * What contacts can give is convex. So the load `L` with an error `e` is given when it is a
 * middle of two loads that are: `L + e = (1 - t) A + t (B + e / t)`, where `B` is the load
 * with a margin that holds `e / t` too, and `A = (L - t B) / (1 - t)` is asked.
 *
 * Both have reserves of their own, `a` and `b`. Moving the centre by `s` adds the moment
 * `s x F`, and the level parts of both sum up to the reserve `r` with
 * `r F.y = (1 - t) a A.y + t b B.y`. Where the two forces lean by unlike angles, a moment
 * about the upright is left. It is at most `t (b + |r|) |B.level - B.y A.level / A.y|`, and
 * half of the margin of the moment is kept for it.
 *
 * @param force Size of the error of the force, newtons.
 * @param moment Size of the error of the moment about `about`, newton metres.
 * @returns Metres, never more than is true. Minus infinity where this says nothing.
 */
export function borrowMassMargin(
  { read }: IBearingReader,
  margin: IMassMargin,
  load: IMassLoad,
  about: Vector,
  force: number,
  moment: number,
): number {
  const { at, push, turn, reserve } = margin;
  const part: number = Math.max(
    force / push,
    (2 * (moment + force * V.distance(about, at))) / turn,
  );
  if (!(part < 1)) return -Infinity;
  const weight: number = V.length(margin.force);
  const up: Vector = V.scale(margin.force, 1 / weight);
  const rest: number = 1 / (1 - part);
  const other: IMassLoad = {
    force: V.scale(V.addScaled(load.force, margin.force, -part), rest),
    moment: V.scale(
      V.add(load.moment, V.cross(V.subtract(about, at), load.force)),
      rest,
    ),
  };
  const [rise, own]: readonly [number, number] = [
    V.dot(load.force, up) - force,
    V.dot(other.force, up),
  ];
  if (rise <= 0 || own <= 0) return -Infinity;
  const asked: IAutoMovieStagingResult<number> = read(other, at);
  if (!asked.success || asked.value === -Infinity) return -Infinity;

  const lean: number = V.length(V.addScaled(other.force, up, -own)) / own;
  const apart: number = (reserve +
    Math.max(Math.abs(asked.value), reserve)) *
    (weight * lean +
    push * (1 +
    lean));
  if (!(apart <= turn / 2)) return -Infinity;
  return asked.value <= reserve
    ? asked.value
    : asked.value - Math.min(1, (part * (weight + push)) / rise) * (asked.value - reserve);
}
