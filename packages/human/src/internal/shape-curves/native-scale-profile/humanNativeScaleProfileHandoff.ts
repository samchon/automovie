import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/AutoMovieHumanNativeScaleProfile";
import { humanNativeScaleProfileSmooth } from "./humanNativeScaleProfileSmooth";
import { humanNativeScaleProfileWeight } from "./humanNativeScaleProfileWeight";

/**
 * Hand one scale over to another between two stations with the endpoint-flat quintic weight, as a root hands its constant root ratio
 * over to its limb's own profile between its rail and its release.
 *
 * @param before The scale held up to `start`.
 * @param after The scale reached at `end` and held past it.
 * @param start Material station, mm, where the handoff begins.
 * @param end Material station, mm, past `start`, where it ends.
 *
 * @evidence contracts/development/implementation.md#principled-implementation s = B + w(A - B) with w the quintic weight; the jet is the product rule B' + w'(A - B) + w(A' - B') and B'' + w''(A - B) + 2w'(A' - B') + w(A'' - B''). The weight's flat ends keep the result C2.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure The value expression is the native root handoff's, term for term, so the composed scale reads the same numbers as the closure it replaces.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Refuses an empty handoff interval.
 * @evidence contracts/development/common.md#meaningful-documentation States the weight, the product rule and the union of breaks.
 * @evidence contracts/development/implementation.md#efficient-algorithms Two scale reads and constant arithmetic per station.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Borrows both scales without copying them.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains both borrowed scales and one sorted break list.
 */
export function humanNativeScaleProfileHandoff(
  before: AutoMovieHumanNativeScaleProfile.IScale,
  after: AutoMovieHumanNativeScaleProfile.IScale,
  start: number,
  end: number,
): AutoMovieHumanNativeScaleProfile.IScale {
  if (end <= start)
    throw new Error("scale handoff needs an increasing interval");
  const length: number = end - start;
  function read(station: number): AutoMovieVector2Tuple {
    const b: AutoMovieVector2Tuple = before(station);
    const a: AutoMovieVector2Tuple = after(station);
    const h: number = humanNativeScaleProfileSmooth((station - start) / length);
    return [b[0] + h * (a[0] - b[0]), b[1] + h * (a[1] - b[1])];
  }
  function jet(station: number): AutoMovieHumanNativeScaleProfile.IJet {
    const b: AutoMovieHumanNativeScaleProfile.IJet = before.jet(station);
    const a: AutoMovieHumanNativeScaleProfile.IJet = after.jet(station);
    const [w, w1, w2]: [number, number, number] = humanNativeScaleProfileWeight(
      (station - start) / length,
      length,
    );
    function order(k: 0 | 1): [number, number, number] {
      const d: number = a.value[k] - b.value[k];
      const d1: number = a.first[k] - b.first[k];
      const d2: number = a.second[k] - b.second[k];
      return [
        b.value[k] + w * d,
        b.first[k] + w1 * d + w * d1,
        b.second[k] + w2 * d + 2 * w1 * d1 + w * d2,
      ];
    }
    const [u, v]: [number, number, number][] = [order(0), order(1)];
    return {
      value: [u![0], v![0]],
      first: [u![1], v![1]],
      second: [u![2], v![2]],
    };
  }
  const held: AutoMovieVector2Tuple | null = before.constant;
  const reached: AutoMovieVector2Tuple | null = after.constant;
  const constant: AutoMovieVector2Tuple | null =
    held !== null &&
    reached !== null &&
    held[0] === reached[0] &&
    held[1] === reached[1]
      ? [held[0], held[1]]
      : null;
  return Object.assign(read, {
    jet,
    breaks: [...new Set([...before.breaks, ...after.breaks, start, end])].sort(
      (x: number, y: number): number => x - y,
    ),
    constant,
  });
}
