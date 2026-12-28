import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbForm } from "./IHumanLimbForm";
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
  const { band, crest, depth, round = [] } = digit.reach;
  if (!band) return digit;
  const { from, to } = base.reach;
  // The base goes on as it is before its end closes round, so a digit beyond it does not count as standing out.
  const last: number = Math.min(
    to,
    ...(base.reach.round ?? []).filter((end) => end.to > end.from).map((end) => end.from),
  );
  const own: IHumanLimbTube["at"] = crest
    ? leadBack(digit, base, last, crest)
    : digit.at;
  /** Share of its way under the skin of the base that a section has gone. */
  const under = (place: number): number => 1 -
    U.smoothstepBetween(0, 1, (place - band.from) / (band.to - band.from));
  const press = (
    point: AutoMovieVector3Tuple,
    share: number,
  ): AutoMovieVector3Tuple => {
    if (share <= 0) return point;
    const first: ReturnType<IHumanLimbTube["frame"]> = base.frame(from);
    const beside: number = base.placeOf(point) ??
      (V.dot(first.along, V.sub(point, first.origin)) < 0 ? from : last);
    const level: number = Math.min(last, beside);
    // What lies deeper already stays: near the axis of the base the ways in meet, and the digit would run through itself.
    const sink: number = Math.max(
      0,
      base.over(point, level) + depth * digit.girdle,
    );
    return V.sub(point, V.scale(base.bearing(point, level).out, share * sink));
  };
  const bare = (place: number, direction: number): AutoMovieVector3Tuple => press(
    own(place, direction),
    under(place),
  );
  const root: number | undefined = round.find((end) => end.to < end.from)?.from;
  if (root === undefined) return { ...digit, at: bare };
  const origin: AutoMovieVector3Tuple = digit.frame(root).origin;
  const middle: AutoMovieVector3Tuple = V.scale(
    TURNS.map((turn) => bare(root, turn)).reduce((sum, point) =>
      V.add(sum, point),
    ),
    1 / TURNS.length,
  );
  const span = (place: number): number => V.distance(
    digit.at(place, 0),
    digit.at(place, 180),
  );
  const whole: number = span(root);
  /** What the section at the root still lacks of its way under the skin. */
  const left: number = 1 - under(root);
  return {
    ...digit,
    at: (place, direction) => {
      if (place >= root) return bare(place, direction);
      const way: AutoMovieVector3Tuple = V.sub(
        digit.frame(place).origin,
        origin,
      );
      const closed: AutoMovieVector3Tuple = V.add(
        V.add(middle, way),
        V.scale(V.sub(bare(root, direction), middle), span(place) / whole),
      );
      return press(closed, left > 0 ? 1 - (1 - under(place)) / left : 1);
    },
  };
}
/** Direction of the back of a digit, in degrees. */
const BACK: number = 90;
/** Places at which the back of a digit is compared with the end of its base. */
const PLACES: number = 28;
/** The back meets the skin of the base to this many millimetres. */
const LEVEL: number = 0.05;

const ROUNDS: number = 30;

/**
 * Skin of a digit whose back goes on from that of its base. Where the base begins to close, the back of the digit is raised or lowered to
 * the skin of the base there, and from there it passes evenly to its own. Its sides and its sole stay.
 */
function leadBack(
  digit: IHumanLimbTube, base: IHumanLimbTube, last: number, crest: NonNullable<IHumanLimbForm.IReach["crest"]>,
): IHumanLimbTube["at"] {
  let start: number = crest.from;
  let top: AutoMovieVector3Tuple = digit.at(start, BACK);
  let bestPlace: number = base.placeOf(top) ?? base.reach.to;
  let least: number = Math.abs(bestPlace - last);
  for (let i: number = 1; i <= PLACES; ++i) {
    const place: number = crest.from + (crest.to - crest.from) * i / PLACES;
    const point: AutoMovieVector3Tuple = digit.at(place, BACK);
    const onBase: number = base.placeOf(point) ?? base.reach.to;
    const distance: number = Math.abs(onBase - last);
    if (distance < least) {
      start = place;
      top = point;
      bestPlace = onBase;
      least = distance;
    }
  }
  // A crest ending at its nearest section has no room to fall back to
  // the digit. Preserve the original skin throughout that interval.
  if (start >= crest.to) return digit.at;
  // Measure the base's dorsal height at this digit's own forefoot exit rather than extrapolating to the distal cap.
  const atBase: number = Math.min(last, bestPlace);
  const { front }: ReturnType<IHumanLimbTube["frame"]> = digit.frame(start);
  const over = (way: number): number => base.over(V.add(top, V.scale(front, way)), atBase);
  // A back that stands out of the base comes down to it, by less than its own mean radius. One that passes beside the base keeps its own way.
  const [low, high]: readonly [number, number] = over(0) > 0 ? [-digit.girdle, 0] : [0, base.girdle];
  const rise: number | null = AutoMovieGeometryIllinois.root(over, low, high, LEVEL, ROUNDS);
  if (rise === null) return digit.at;
  return (place, direction) => {
    const up: number = Math.max(
      0,
      AutoMovieGeometryMath.sin(direction * Math.PI / 180),
    );
    const share: number = 1 - U.smoothstepBetween(start, crest.to, place);
    return V.add(
      digit.at(place, direction),
      V.scale(digit.frame(place).front, rise * share * up * up),
    );
  };
}
