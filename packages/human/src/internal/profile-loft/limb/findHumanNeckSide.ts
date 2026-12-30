import { AutoMovieGeometryIllinois } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";

/** Directions between two trials, in degrees. */
const TURN: number = 3;
/** The height is met this closely, in millimetres. */
const LEVEL: number = 1e-3;
const ROUNDS: number = 30;
/** Half a millimetre of lateral relief is indistinguishable under the neck tape. */
const FLAT: number = 0.5;

type Range = { readonly sideNeck: number; readonly low: number; readonly high: number };
interface ISide {
  readonly point: AutoMovieVector3Tuple;
  readonly place: number;
  readonly turn: number;
}

/**
 * Left side neck point: the skin farthest to the side at its height.
 *
 * The sides narrow by more than they rise, so a section that leans is widest at another height than the point has.
 *
 * @param places Height of the point in millimetres and the two places between which it lies.
 * @param otherwise What stands where no skin of the left side has that height.
 */
export function findHumanNeckSide(
  at: IHumanLimbTube["at"], range: Range,
  otherwise: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const side = findHumanNeckSide.locate(at, range);
  return side && side.point[0] > otherwise[0] ? side.point : otherwise;
}

export namespace findHumanNeckSide {
  /** Keep the actual section and direction so the drawing can carry the start of the bust tape. */
  export function locate(
    at: IHumanLimbTube["at"],
    { sideNeck, low, high }: Range,
    base = false,
  ): ISide | undefined {
    // Each direction uses the same two section planes. Sampling a
    // whole end ring together shares its frame and fitted coefficients.
    const ring = (place: number): AutoMovieVector3Tuple[] => {
      const points: AutoMovieVector3Tuple[] = [];
      for (let turn: number = TURN - 90; turn < 90; turn += TURN)
        points.push(at(place, turn));
      return points;
    };
    const lower: AutoMovieVector3Tuple[] = ring(low);
    const upper: AutoMovieVector3Tuple[] = ring(high);
    const read = (turn: number, index?: number): ISide | undefined => {
      // Illinois reads both ends before it can accept the lower one.
      // Every other accepted point is its last sample, including at the limit.
      let first: AutoMovieVector3Tuple | undefined;
      let last: AutoMovieVector3Tuple | undefined;
      const place = AutoMovieGeometryIllinois.root(
        (p) => {
          last = index !== undefined && p === low ? lower[index]!
            : index !== undefined && p === high ? upper[index]!
            : at(p, turn);
          if (p === low) first = last;
          return last[1] - sideNeck;
        },
        low,
        high,
        LEVEL,
        ROUNDS,
      );
      return place === null
        ? undefined
        : { place, turn, point: place === low ? first! : last! };
    };
    const samples: (ISide | undefined)[] | undefined = base ? [] : undefined;
    let best: ISide | undefined;
    let previous: ISide | undefined;
    let before: ISide | undefined;
    let after: ISide | undefined;
    for (let turn = TURN - 90; turn < 90; turn += TURN) {
      const one = read(turn, (turn + 90) / TURN - 1);
      if (one && one.point[0] > (best?.point[0] ?? 0)) {
        best = one;
        before = previous;
      } else if (best && previous === best) after = one;
      previous = one;
      samples?.push(one);
    }
    if (!best) return undefined;
    if (best.turn === TURN - 90) before = read(-90);
    if (best.turn === 90 - TURN) after = read(90);
    if (!before || !after) return best;
    const bend = before.point[0] - 2 * best.point[0] + after.point[0];
    const turn = bend < 0 ? best.turn + TURN * (before.point[0] - after.point[0]) / (2 * bend) : best.turn;
    const refined = turn === best.turn ? undefined : read(turn);
    const top = refined && refined.point[0] > best.point[0] ? refined : best;
    if (!samples) return top;
    // The base tape rests across the flat, whereas the bust tape starts at
    // the outermost point. Reuse the height intersections on either side.
    const inner = top.point[0] - FLAT;
    let back = Infinity;
    let front = -Infinity;
    for (let i = 1; i < samples.length; ++i) {
      const a = samples[i - 1]?.point;
      const b = samples[i]?.point;
      if (!a || !b || (a[0] < inner) === (b[0] < inner)) continue;
      const z = a[2] + (b[2] - a[2]) * (inner - a[0]) / (b[0] - a[0]);
      back = Math.min(back, z);
      front = Math.max(front, z);
    }
    return front > back
      ? { ...top, point: [top.point[0], sideNeck, (back + front) / 2] }
      : top;
  }
}
