import type { IAutoMovieColor } from "@automovie/interface";

import type { IHumanBrowPaint } from "../brow-appearance/IHumanBrowPaint";
import { humanHairTint } from "../hair-material/humanHairTint";

/**
 * Paint brows over one body's vertex factors.
 *
 * A renderer multiplies the material base by the factor, so a covered share
 * `a` of tint `t` over a base `b` with factor `f` needs `(1 - a) f + a t / b`.
 * A mesh colour may not pass one, while a light brow can be brighter than the
 * skin. The base then takes the brightest factor and every factor is divided by
 * it, which leaves each product, the drawn colour, as it was.
 *
 * @param base Linear RGB material base, every channel positive.
 * @param factors Three factors per drawn vertex; only read.
 * @param sources Prepared vertex behind each drawn vertex, or null when equal.
 * @param brows At most one paint per side, on disjoint prepared vertices.
 * @throws {RangeError} If the base has a black channel.
 */
export function paintHumanBrowColors(
  base: readonly [number, number, number],
  factors: ArrayLike<number>,
  sources: Int32Array | null,
  brows: readonly IHumanBrowPaint[],
): { readonly base: readonly [number, number, number]; readonly factors: Float32Array } {
  if (!base.every((value: number): boolean => value > 0))
    throw new RangeError("Brow paint requires a positive skin base.");
  const shares: Map<number, { readonly share: number; readonly color: readonly [number, number, number] }> = new Map();
  for (const brow of brows) {
    const { r, g, b }: IAutoMovieColor = humanHairTint(brow.color);
    brow.vertices.forEach((vertex: number, row: number): void => {
      shares.set(vertex, { share: brow.coverage[row]!, color: [r, g, b] });
    });
  }
  const painted: Float64Array = Float64Array.from(factors);
  const most: [number, number, number] = [1, 1, 1];
  for (let drawn: number = 0; drawn < painted.length / 3; ++drawn) {
    const paint: ReturnType<typeof shares.get> = shares.get(
      sources === null ? drawn : sources[drawn]!,
    );
    if (paint === undefined) continue;
    for (let k: number = 0; k < 3; ++k) {
      const value: number = (1 -
        paint.share) * painted[3 * drawn +
        k]! +
        (paint.share *
        paint.color[k]!) / base[k]!;
      painted[3 * drawn + k] = value;
      most[k] = Math.max(most[k]!, value);
    }
  }
  return {
    // A drawn colour never passes one, so only rounding can.
    base: [Math.min(1, base[0] * most[0]), Math.min(1, base[1] * most[1]), Math.min(1, base[2] * most[2])],
    factors: Float32Array.from(painted, (
      value: number,
      index: number,
    ): number => value / most[index % 3]!),
  };
}
