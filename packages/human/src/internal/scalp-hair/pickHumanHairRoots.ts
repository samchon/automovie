import type { IHumanHairRandom } from "./IHumanHairRandom";
import type { IHumanHairRoots } from "./IHumanHairRoots";
import type { IHumanPickedHairRoots } from "./IHumanPickedHairRoots";
import { createHumanHairRandom } from "./createHumanHairRandom";

/**
 * Pick the follicles to draw, more of them where the scalp shows.
 *
 * A cut has fewer hairs than follicles, so each one drawn stands for several
 * and is as much wider. Along a part or a hairline nothing lies over the roots,
 * and wide hairs show there as single stitches. Hair farther in covers its own
 * roots. A follicle is drawn with the chance that its place shows, or with a
 * common one that uses up the rest of the budget, and stands for the inverse of
 * that chance. So the cover of the scalp stays the same everywhere.
 *
 * The chances order the follicles, a uniform draw over the chance. This is the
 * sequential Poisson sampling of order statistics: the leading ones make the
 * sample, and every shorter lead is a thinner sample of the same kind.
 *
 * @param roots Follicles of the whole scalp.
 * @param count Follicles to pick, at most all.
 * @param shown Share of a follicle's place that shows, from zero to one.
 */
export function pickHumanHairRoots(
  roots: IHumanHairRoots,
  count: number,
  shown: (root: number) => number,
): IHumanPickedHairRoots {
  const shares: Float64Array = Float64Array.from({ length: roots.count }, (_: unknown, i: number): number => shown(i));
  // The common chance grows until the chances add up to the budget.
  const sorted: Float64Array = shares.slice().sort().reverse();
  let common: number = 1;
  let taken: number = 0;
  for (let i: number = 0; i < sorted.length; ++i) {
    common = Math.min(1, Math.max(0, count - taken) / (sorted.length - i));
    if (sorted[i]! <= common) break;
    taken += sorted[i]!;
  }
  const random: IHumanHairRandom = createHumanHairRandom(PICK);
  const chances: Float64Array = shares.map((share: number): number => Math.max(common, share));
  const ranks: Float64Array = chances.map((chance: number): number => random.next() / chance);
  const order: Uint32Array = Uint32Array.from({ length: roots.count }, (_: unknown, i: number): number => i)
    .sort((a: number, b: number): number => ranks[a]! - ranks[b]!).subarray(0, count);
  const triple = (source: Float64Array): Float64Array =>
    Float64Array.from({ length: 3 * count }, (_: unknown, i: number): number => source[3 * order[Math.floor(i / 3)]! + i % 3]!);
  return {
    count,
    positions: triple(roots.positions),
    normals: triple(roots.normals),
    edges: Float64Array.from(order, (i: number): number => roots.edges[i]!),
    keys: Uint32Array.from(order, (i: number): number => roots.keys[i]!),
    stands: Float64Array.from(order, (i: number): number => 1 / chances[i]!),
  };
}

/** Opens the pick apart from the growth. */
const PICK: number = 0x2c1b3c6d;
