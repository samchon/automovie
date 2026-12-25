import {
  AutoMovieGeometrySolidVector as V,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * Let a digit rise out of the skin of its hand or foot. Where its band begins
 * it lies wholly under that skin, and from the end of the band on it has its
 * own. A digit that began over the skin would stand on it as a step.
 *
 * @param base Skin of the hand or the foot without its digits.
 * @returns The digit with the skin that it has beside that base.
 */
export function raiseHumanDigit(
  digit: IHumanLimbTube,
  base: IHumanLimbTube,
): IHumanLimbTube {
  const { band, depth } = digit.reach;
  if (!band) return digit;
  const { from, to } = base.reach;
  // The base goes on as it is before its end closes round, so a digit beyond it does not count as standing out.
  const last: number = Math.min(
    to,
    ...(base.reach.round ?? []).filter((end) => end.to > end.from).map((end) => end.from),
  );
  return { ...digit, at: (place, direction) => {
    const point: AutoMovieVector3Tuple = digit.at(place, direction);
    if (place >= band.to) return point;
    const first: ReturnType<IHumanLimbTube["frame"]> = base.frame(from);
    const beside: number = base.placeOf(point) ?? (V.dot(first.along, V.sub(point, first.origin)) < 0 ? from : last);
    const level: number = Math.min(last, beside);
    const under: number = 1 - U.smoothstepBetween(0, 1, (place - band.from) / (band.to - band.from));
    // What lies deeper already stays: near the axis of the base the ways in meet, and the digit would run through itself.
    const sink: number = Math.max(0, base.over(point, level) + depth * digit.girdle);
    return V.sub(point, V.scale(base.bearing(point, level).out, under * sink));
  } };
}
