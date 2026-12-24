import type { IAutoMovieResolvedFrameDerived } from "@automovie/interface";

import type { IFrameRates } from "./IFrameRates";
import type { IRateGround } from "./IRateGround";
import { placeMiddle } from "./placeMiddle";

/**
 * Bound the weighted mean of some frames by the bounds of each, or say what is missing.
 *
 * The places have the same mean. With `B` the turn from the mean attitude to one member and
 * `K(B) = trace(B) 1 - B`, the mean turns by the inverse of `K(sum(w B))` times
 * `sum(w K(B) spin)`, and no `K(B)` lengthens by more than 2. The least stretch of
 * `K(sum(w B))` is at least twice the sum of the weights times the cosines of the turns `B`.
 * It is read half way and falls from there by at most twice of what the members turn.
 * Where it can reach 0 the mean has no bound, and its higher rates have none here.
 */
export function betweenRates(
  ground: IRateGround,
  frame: IAutoMovieResolvedFrameDerived,
  members: readonly IFrameRates[],
  weights: readonly number[],
): IFrameRates | string {
  const total: number = weights.reduce(
    (sum: number, weight: number): number => sum + weight,
    0,
  );
  const place: Float64Array = new Float64Array(5);
  let spin: number = 0;
  for (const [member, rates] of members.entries()) {
    const share: number = weights[member]! / total;
    if (share === 0) continue;
    for (let order: number = 0; order < 5; ++order)
      place[order]! += share * rates.place[order]!;
    spin += share * rates.turn[1]!;
  }
  if (spin === 0) return { place, turn: Float64Array.of(1, 0, 0, 0, 0) };

  const middle = placeMiddle(ground, [frame, ...frame.of]);
  if (typeof middle === "string") return middle;
  const [mean, ...others] = middle.map(({ rotation }) => rotation);
  const { start, end } = ground.interval;
  let least: number = -(end - start) * spin;
  for (const [member, { x, y, z, w }] of others.entries()) {
    const half: number = mean!.x * x + mean!.y * y + mean!.z * z + mean!.w * w;
    least += 2 * (weights[member]! / total) * (2 * half * half - 1);
  }
  return {
    place,
    turn: Float64Array.of(
      1,
      least > 0 ? (2 * spin) / least : Infinity,
      Infinity,
      Infinity,
      Infinity,
    ),
  };
}
