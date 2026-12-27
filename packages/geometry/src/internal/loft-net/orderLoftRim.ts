import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

type Point = readonly [number, number, number];

/**
 * Recover the order of a single exit sampled more than once by the
 * edges of a fan. A face walk is topological: the feet of successive
 * edge midpoints on the curved intersection need not advance along it.
 *
 * Keep the winding, the seam and every unambiguous neighbour. Between
 * two such neighbours require the measured crossings to retrace the
 * same arc. A folded branch or a second exit must keep its own order.
 * No crossing, surface address or material share is interpolated.
 *
 * @param chain Crossing numbers along a closed face walk.
 * @param turn Bearing of a crossing on the part coming out, in turns.
 * @param points Actual meetings on the original pair, by crossing number.
 * @param near Precision of one meeting in world units.
 * @param length Distance along the emerging part to the measured station.
 */
export function orderLoftRim(
  chain: readonly number[], turn: (id: number) => number, points: readonly Point[], near: number,
  length: (id: number) => number,
): readonly number[] {
  const count = chain.length;
  if (count < 4) return chain;
  const turns = chain.map(turn);
  const phase = new Float64Array(count);
  let wrap = 0;
  for (let i = 0; i < count; ++i) {
    phase[i] = turns[i]! + wrap;
    const delta = turns[(i + 1) % count]! - turns[i]!;
    if (Math.abs(delta) === 0.5) return chain;
    wrap -= Math.round(delta);
  }
  if (Math.abs(wrap) !== 1) return chain;
  const at = (i: number) => wrap * phase[i % count]! + Math.floor(i / count);
  // A knot stays put if all earlier bearings precede it and all later
  // ones follow it. Include the neighbouring lap on both sides.
  const earlier = new Float64Array(count);
  let high = -Infinity;
  for (let i = 0; i < 2 * count; ++i) {
    if (i >= count) earlier[i - count] = high;
    high = Math.max(high, at(i));
  }
  let low = Infinity;
  const anchors: number[] = [];
  for (let i = 3 * count - 1; i >= count; --i) {
    const angle = at(i);
    if (i < 2 * count && earlier[i - count]! < angle && angle < low)
      anchors.push(i - count);
    low = Math.min(low, angle);
  }
  if (anchors.length < 2 || anchors.length === count) return chain;
  anchors.reverse();
  const result = chain.slice();
  for (const [k, from] of anchors.entries()) {
    const to = anchors[k + 1] ?? anchors[0]! + count;
    if (to - from < 3 || at(to) - at(from) >= 0.5) continue;
    const local = Array.from({ length: to - from + 1 }, (_, j) => from + j);
    local.sort((a, b) => at(a) - at(b));
    // Equal turns do not distinguish two exits, even if both face out.
    if (local.some((i, j) => j > 0 && at(i) === at(local[j - 1]!))) continue;
    const point = (i: number) => points[chain[i % count]!]!;
    if (!retraced(local, from, point, near, at, (i) => length(chain[i % count]!))) continue;
    for (let j = 1; j < local.length - 1; ++j)
      result[(from + j) % count] = chain[local[j]! % count]!;
  }
  return result;
}

/** Compare each original chord with the ordered polyline it would span.
 * The two ends can each move by near, and each interior measurement
 * can lengthen its two incident segments by near apiece. Prefix lengths
 * keep the comparison linear. Length alone misses a branch running
 * parallel to another one. At every intermediate bearing compare the
 * two axial stations independently on the unrolled sketch.
 */
function retraced(
  local: readonly number[], first: number, point: (i: number) => Point, near: number,
  turn: (i: number) => number, length: (i: number) => number,
): boolean {
  const distance = (a: Point, b: Point) => hypotBinary64(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const lengths = new Float64Array(local.length);
  const rank = new Int32Array(local.length);
  const heights = new Float64Array(local.length);
  for (const [j, i] of local.entries()) {
    rank[i - first] = j;
    heights[j] = length(i);
    if (j) lengths[j] = lengths[j - 1]! + distance(point(local[j - 1]!), point(i));
  }
  // A single retrace covers each interval at most three times.
  const visits = new Uint8Array(local.length);
  for (let j = 1; j < local.length; ++j) {
    const a = rank[j - 1]!;
    const b = rank[j]!;
    const steps = Math.abs(b - a);
    const low = Math.min(a, b);
    const high = Math.max(a, b);
    for (let k = low; k < high; ++k) if (++visits[k]! > 3) return false;
    if (steps === 1) continue;
    const chord = distance(point(first + j - 1), point(first + j));
    if (Math.abs(lengths[b]! - lengths[a]!) > chord + 2 * near * steps) return false;
    const from = turn(local[low]!);
    const span = turn(local[high]!) - from;
    for (let k = low + 1; k < high; ++k) {
      const t = (turn(local[k]!) - from) / span;
      const expected = heights[low]! + t * (heights[high]! - heights[low]!);
      if (Math.abs(heights[k]! - expected) > 2 * near) return false;
    }
  }
  return true;
}
