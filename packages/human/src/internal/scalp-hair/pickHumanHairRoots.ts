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
 * @param shown Share of a follicle's place that shows, from zero to one. Omit for an even draw.
 */
export function pickHumanHairRoots(
  roots: IHumanHairRoots,
  count: number,
  shown?: (root: number) => number,
): IHumanPickedHairRoots {
  if (count === 0) return {
    count, positions: new Float64Array(), normals: new Float64Array(),
    edges: new Float64Array(), keys: new Uint32Array(), stands: new Float64Array(),
  };
  // With an even draw each chance is count / N. At a full budget every
  // share is at most the common chance of one, whatever the hairline.
  const common: number = count / roots.count;
  const chances: Float64Array | undefined = shown && count < roots.count
    ? distribution(roots.count, count, shown)
    : undefined;
  const { positions, normals, edges, keys }: IHumanHairRoots = roots;
  const ranks: Float64Array = spread(positions, roots.count);
  const order: Uint32Array = new Uint32Array(roots.count);
  // A draw below its chance has rank below one. If these draws fill the
  // budget, no other rank needs sorting. Otherwise extend the search.
  let size: number = 0;
  for (let i: number = 0; i < ranks.length; ++i) {
    const chance: number = chances?.[i] ?? common;
    const rank: number = chance === 0 ? Infinity : ranks[i]! / chance;
    ranks[i] = rank;
    if (rank < 1) order[size++] = i;
  }
  if (size < count)
    for (let i: number = 0; i < ranks.length; ++i)
      if (ranks[i]! >= 1 && ranks[i]! < 2) order[size++] = i;
  if (size < count)
    for (let i: number = 0; i < ranks.length; ++i)
      if (ranks[i]! >= 2) order[size++] = i;
  order.subarray(0, size).sort((a: number, b: number): number =>
    ranks[a] === ranks[b] ? a - b : ranks[a]! - ranks[b]!);
  const picked: IHumanPickedHairRoots = {
    count,
    positions: new Float64Array(3 * count),
    normals: new Float64Array(3 * count),
    edges: new Float64Array(count),
    keys: new Uint32Array(count),
    stands: new Float64Array(count),
  };
  for (let i: number = 0; i < count; ++i) {
    const root: number = order[i]!;
    for (let axis: number = 0; axis < 3; ++axis) {
      picked.positions[3 * i + axis] = positions[3 * root + axis]!;
      picked.normals[3 * i + axis] = normals[3 * root + axis]!;
    }
    picked.edges[i] = edges[root]!;
    picked.keys[i] = keys[root]!;
    picked.stands[i] = 1 / (chances?.[root] ?? common);
  }
  return picked;
}

/** Draw the exposed roots first and spend the rest of the budget evenly. */
function distribution(
  size: number,
  count: number,
  shown: (root: number) => number,
): Float64Array {
  const shares: Float64Array = new Float64Array(size);
  let wanted: number = 0;
  for (let i: number = 0; i < size; ++i) {
    const share: number = shown(i);
    shares[i] = share;
    wanted += share;
  }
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
  for (let i: number = 0; i < size; ++i)
    shares[i] = Math.max(common, shares[i]!);
  return shares;
}

/**
 * Spread draws in Morton order. Three stable byte passes keep input order on ties.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js/blob/dev/examples/jsm/utils/SortUtils.js)
 *   uses cumulative byte counts and a backward scatter for stable radix sorting.
 */
function spread(positions: Float64Array, count: number): Float64Array {
  const low: number[] = [Infinity, Infinity, Infinity];
  const high: number[] = [-Infinity, -Infinity, -Infinity];
  for (let i: number = 0; i < 3 * count; ++i) {
    const value: number = positions[i]!;
    const axis: number = i % 3;
    low[axis] = Math.min(low[axis]!, value);
    high[axis] = Math.max(high[axis]!, value);
  }
  const size: number = Math.max(
    high[0]! - low[0]!, high[1]! - low[1]!, high[2]! - low[2]!,
  );
  const out: Float64Array = new Float64Array(count);
  if (size === 0) {
    for (let i: number = 0; i < count; ++i) out[i] = (i + 0.5) * GOLDEN % 1;
    return out;
  }
  const codes: Uint32Array = new Uint32Array(count);
  for (let i: number = 0; i < count; ++i) {
    let code: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      const cell: number = Math.min(
        255,
        Math.floor(256 * (positions[3 * i + axis]! - low[axis]!) / size),
      );
      for (let bit: number = 0; bit < 8; ++bit)
        code |= (cell >> bit & 1) << (3 * bit + axis);
    }
    codes[i] = code;
  }
  // Borrow the output for the middle pass. Each root index and each
  // cumulative bin count is bounded by the uint32 follicle count.
  const order: Uint32Array = new Uint32Array(count);
  const scratch: Uint32Array = new Uint32Array(out.buffer, 0, count);
  const ends: Uint32Array = new Uint32Array(256);
  for (let shift: number = 0; shift < 24; shift += 8) {
    ends.fill(0);
    for (let i: number = 0; i < count; ++i)
      ++ends[codes[i]! >>> shift & 255]!;
    for (let bin: number = 1; bin < ends.length; ++bin)
      ends[bin]! += ends[bin - 1]!;
    const target: Uint32Array = shift === 8 ? scratch : order;
    const source: Uint32Array = shift === 8 ? order : scratch;
    for (let i: number = count - 1; i >= 0; --i) {
      const root: number = shift === 0 ? i : source[i]!;
      target[--ends[codes[root]! >>> shift & 255]!] = root;
    }
  }
  for (let i: number = 0; i < count; ++i)
    out[order[i]!] = (i + 0.5) * GOLDEN % 1;
  return out;
}

/** The smaller share of the golden section, whose multiples fill the range most evenly. */
const GOLDEN: number = (3 - Math.sqrt(5)) / 2;
