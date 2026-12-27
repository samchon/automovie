import {
  AutoMovieGeometrySolidVector as V,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";

/** Directions round a section from which its middle is read. */
const TURNS: readonly number[] = Array.from({ length: 12 }, (_, i) => 30 * i);

/**
 * Let a digit rise out of the skin of its hand or foot. Where its band begins
 * it lies wholly under that skin, and from the end of the band on it has its
 * own. A digit that began over the skin would stand on it as a step.
 *
 * The buried end closes round from the section that lies under the skin. An end that closed first
 * and was pressed under the skin then would have an edge where the skin runs back on itself.
 *
 * @param base Skin of the hand or the foot without its digits.
 * @returns The digit with the skin that it has beside that base.
 */
export function raiseHumanDigit(
  digit: IHumanLimbTube,
  base: IHumanLimbTube,
): IHumanLimbTube {
  const { band, depth, round = [] } = digit.reach;
  if (!band) return digit;
  const { from, to } = base.reach;
  // The base goes on as it is before its end closes round, so a digit beyond it does not count as standing out.
  const last: number = Math.min(
    to,
    ...(base.reach.round ?? []).filter((end) => end.to > end.from).map((end) => end.from),
  );
  /** Share of its way under the skin of the base that a section has gone. */
  const under = (place: number): number => 1 - U.smoothstepBetween(0, 1, (place - band.from) / (band.to - band.from));
  const press = (point: AutoMovieVector3Tuple, share: number): AutoMovieVector3Tuple => {
    if (share <= 0) return point;
    const first: ReturnType<IHumanLimbTube["frame"]> = base.frame(from);
    const beside: number = base.placeOf(point) ?? (V.dot(first.along, V.sub(point, first.origin)) < 0 ? from : last);
    const level: number = Math.min(last, beside);
    // What lies deeper already stays: near the axis of the base the ways in meet, and the digit would run through itself.
    const sink: number = Math.max(0, base.over(point, level) + depth * digit.girdle);
    return V.sub(point, V.scale(base.bearing(point, level).out, share * sink));
  };
  const bare = (place: number, direction: number): AutoMovieVector3Tuple => press(digit.at(place, direction), under(place));
  const root: number | undefined = round.find((end) => end.to < end.from)?.from;
  if (root === undefined) return { ...digit, at: bare };
  const origin: AutoMovieVector3Tuple = digit.frame(root).origin;
  const middle: AutoMovieVector3Tuple = V.scale(TURNS.map((turn) => bare(root, turn)).reduce((sum, point) => V.add(sum, point)), 1 / TURNS.length);
  const span = (place: number): number => V.distance(digit.at(place, 0), digit.at(place, 180));
  const whole: number = span(root);
  /** What the section at the root still lacks of its way under the skin. */
  const left: number = 1 - under(root);
  return { ...digit, at: (place, direction) => {
    if (place >= root) return bare(place, direction);
    const way: AutoMovieVector3Tuple = V.sub(digit.frame(place).origin, origin);
    const closed: AutoMovieVector3Tuple = V.add(V.add(middle, way), V.scale(V.sub(bare(root, direction), middle), span(place) / whole));
    return press(closed, left > 0 ? 1 - (1 - under(place)) / left : 1);
  } };
}
