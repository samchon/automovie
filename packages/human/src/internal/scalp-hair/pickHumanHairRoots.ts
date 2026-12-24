import type { IHumanHairRoots } from "./IHumanHairRoots";
import type { IHumanPickedHairRoots } from "./IHumanPickedHairRoots";

/**
 * Pick the follicles to draw, more of them where the scalp shows.
 *
 * A cut has fewer hairs than follicles, so each one drawn stands for several
 * and is as much wider. Along a part or a hairline nothing lies over the roots,
 * and wide hairs show there as single stitches. Hair farther in covers its own
 * roots. A follicle is drawn with the chance that its place shows, or with a
 * common one that uses up the rest of the budget, and stands for the inverse of
 * that chance. So the cover of the scalp stays the same everywhere. Where more
 * shows than the budget can draw one by one, every chance falls by the same
 * share, and what is drawn still stands for all of the hair that shows.
 *
 * The chances order the follicles, an even draw over the chance. The leading ones
 * make the sample, and every shorter lead is a thinner sample of the same kind.
 * Draws by chance alone leave clumps and gaps, which show in clipped hair. So the
 * draws follow each other along a way through neighbouring places by the golden
 * ratio, and any few follicles in a row hold draws from all over the range.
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
  const shares: Float64Array = Float64Array.from(
    { length: roots.count },
    (_: unknown, i: number): number => shown(i),
  );
  const wanted: number = shares.reduce(
    (sum: number, share: number): number => sum + share,
    0,
  );
  if (wanted > count)
    for (let i: number = 0; i < shares.length; ++i)
    shares[i]! *= count / wanted;
  // The common chance grows until the chances add up to the budget.
  const sorted: Float64Array = shares.slice().sort().reverse();
  let common: number = 1;
  let taken: number = 0;
  for (let i: number = 0; i < sorted.length; ++i) {
    common = Math.min(1, Math.max(0, count - taken) / (sorted.length - i));
    if (sorted[i]! <= common) break;
    taken += sorted[i]!;
  }
  const draws: Float64Array = spread(roots.positions, roots.count);
  const chances: Float64Array = shares.map((share: number): number =>
    Math.max(common, share),
  );
  const ranks: Float64Array = chances.map((chance: number, i: number): number =>
    chance === 0 ? Infinity : draws[i]! / chance,
  );
  const order: Uint32Array = Uint32Array.from({ length: roots.count }, (
    _: unknown,
    i: number,
  ): number => i)
    // A follicle without a chance stands behind all others, in its own order. The others
    // outnumber the budget, since none of their shares is over one.
    .sort((a: number, b: number): number => {
      const [first, second]: readonly [number, number] = [ranks[a]!, ranks[b]!];
      return first === second ? a - b : first - second;
    }).subarray(0, count);
  const triple = (source: Float64Array): Float64Array =>
    Float64Array.from(
      { length: 3 * count },
      (_: unknown, i: number): number => source[3 * order[Math.floor(i / 3)]! + i % 3]!,
    );
  return {
    count,
    positions: triple(roots.positions),
    normals: triple(roots.normals),
    edges: Float64Array.from(order, (i: number): number => roots.edges[i]!),
    keys: Uint32Array.from(order, (i: number): number => roots.keys[i]!),
    stands: Float64Array.from(order, (i: number): number => 1 / chances[i]!),
  };
}

/** Draws between zero and one that differ most among neighbours. */
function spread(positions: Float64Array, count: number): Float64Array {
  const low: number[] = [Infinity, Infinity, Infinity];
  let size: number = 0;
  for (let i: number = 0; i < 3 * count; ++i)
    low[i %
    3] = Math.min(low[i % 3]!, positions[i]!);
  for (let i: number = 0; i < 3 * count; ++i)
    size = Math.max(size, positions[i]! - low[i % 3]!);
  // The bits of the three cells in turn, which keeps near places near in the order.
  const codes: Uint32Array = Uint32Array.from(
    { length: count },
    (_: unknown, i: number): number => {
      let code: number = 0;
      for (let axis: number = 0; axis < 3; ++axis) {
        const cell: number = size === 0
          ? 0
          : Math.min(
              255,
              Math.floor(256 * (positions[3 * i + axis]! - low[axis]!) / size),
            );
        for (let bit: number = 0; bit < 8; ++bit)
          code |= (cell >> bit & 1) << (3 * bit + axis);
      }
      return code;
    },
  );
  const order: Uint32Array = Uint32Array.from(codes, (
    _: number,
    i: number,
  ): number => i)
    .sort((a: number, b: number): number => codes[a]! - codes[b]! || a - b);
  const out: Float64Array = new Float64Array(count);
  order.forEach((root: number, at: number): void => {
    out[root] = (at + 0.5) * GOLDEN % 1;
  });
  return out;
}

/** The smaller share of the golden section, whose multiples fill the range most evenly. */
const GOLDEN: number = (3 - Math.sqrt(5)) / 2;
