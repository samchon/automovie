import { hypotBinary64 } from "../binary64/binary64Operations";
import { createDisjointSet } from "../disjoint-set/createDisjointSet";
import { findDisjointSet } from "../disjoint-set/findDisjointSet";
import { joinDisjointSet } from "../disjoint-set/joinDisjointSet";
import { weldDistance } from "../mesh-topology/weldDistance";
import { closestPackedSegments } from "../segment-geometry/closestPackedSegments";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import { GARMENT_PAIR_TERMS } from "./GARMENT_PAIR_TERMS";

/**
 * Limit the moves of free points until every pair keeps its distance and its side, and leave
 * every solved point where it is.
 *
 * Sweeps first project the moves onto the half-space of each pair, which is exact only along
 * the way between the solved places. So the moved pairs are then measured. One that is too near
 * halves the moves of its own points.
 *
 * Two features come nearer by at most the sum of their greatest moves. A connected group that
 * still has such a pair at the end keeps moves of half the tolerance, with which every pair of
 * it holds. Thus the number of sweeps and halvings affects smoothness, never acceptance.
 *
 * @param flat Places of the points without their moves, three coordinates each.
 * @param moved The moves, changed in place.
 * @param free Whether a point may move, 1 or 0.
 * @param reach Greatest length of the move of each point.
 * @param pairs Four points of each pair, first those of a point and a face, then those of two edges.
 * @param faces Number of entries of `pairs` that belong to points and faces.
 * @param terms `GARMENT_PAIR_TERMS` numbers of each pair.
 * @param farthest Greatest of all reaches.
 * @param tolerance Metres by which a pair may miss its distance.
 */
export function limitGarmentBends(props: {
  flat: Float64Array;
  moved: Float64Array;
  free: Uint8Array;
  reach: Float64Array;
  pairs: readonly number[];
  faces: number;
  terms: readonly number[];
  farthest: number;
  tolerance: number;
}): void {
  const { flat, moved, free, reach, pairs, faces, terms, farthest, tolerance } = props;
  if (!pairs.length) return;
  const enough: number = Math.max(0, tolerance);
  // The sweeps see the first order of the moves. The other half is left for what they miss.
  const slack: number = enough / 2;
  // Spend at most one round per binary place between bend and resolution. A zero tolerance
  // still has a finite rounding scale.
  const resolution: number = Math.max(slack, weldDistance(farthest), Number.MIN_VALUE);
  let budget: number = 1;
  for (let span: number = farthest; span > resolution; span /= 2) ++budget;
  for (let round: number = 0; round < budget; ++round) {
    let changed: boolean = false;
    for (let i: number = 0, k: number = 0; i < pairs.length; i += 4, k += GARMENT_PAIR_TERMS) {
      const lack: number = residual(i, k);
      if (lack <= slack) continue;
      let norm: number = 0;
      for (let j: number = 0; j < 4; ++j)
        norm += terms[k + j]! * free[pairs[i + j]!]! * terms[k + j]!;
      if (norm <= 0 || lack > Number.MAX_VALUE * Math.min(1, norm)) continue;
      const push: number = lack / norm;
      for (let j: number = 0; j < 4; ++j) {
        const share: number = terms[k + j]! * free[pairs[i + j]!]!;
        if (share === 0) continue;
        for (let axis: number = 0; axis < 3; ++axis)
          moved[3 * pairs[i + j]! + axis]! += share * (push * terms[k + 4 + axis]!);
      }
      changed = true;
    }
    if (!changed) break;
    // The projection of another point can increase the bend of this one.
    // Restore its search ball before accepting any solution.
    for (let v: number = 0; v < free.length; ++v) if (free[v]) shorten(v, reach[v]!);
  }

  const placed: Float64Array = new Float64Array(moved.length);
  const ways: Float64Array = new Float64Array(free.length);
  const shares: Float64Array = new Float64Array(3);
  /** The points moved since the pairs were measured, and those of the pairs that are too near. */
  let stale: Uint8Array = new Uint8Array(free.length).fill(1);
  let short: Uint8Array = new Uint8Array(free.length);
  for (let round: number = 0; ; ++round) {
    for (let v: number = 0; v < free.length; ++v) {
      if (!stale[v]) continue;
      ways[v] = lengthOf(v);
      for (let k: number = 3 * v; k < 3 * v + 3; ++k) placed[k] = flat[k]! + moved[k]!;
    }
    short.fill(0);
    let clear: boolean = true;
    for (let i: number = 0, k: number = 0; i < pairs.length; i += 4, k += GARMENT_PAIR_TERMS) {
      const a: number = pairs[i]!;
      const b: number = pairs[i + 1]!;
      const c: number = pairs[i + 2]!;
      const d: number = pairs[i + 3]!;
      if (!stale[a] && !stale[b] && !stale[c] && !stale[d]) continue;
      if (keeps(i < faces, a, b, c, d, k)) continue;
      clear = false;
      for (const v of [a, b, c, d]) if (free[v]) short[v] = 1;
    }
    if (clear) return;
    if (round === budget) break;
    for (let v: number = 0; v < free.length; ++v) if (short[v]) contract(v, 1 / 2);
    [stale, short] = [short, stale];
  }

  // The halved points can keep pushing the trouble on to their neighbours. All points that are
  // joined by pairs then stay within the moves that no pair can miss.
  const parent: ReturnType<typeof createDisjointSet> = createDisjointSet(free.length);
  for (let i: number = 0; i < pairs.length; i += 4) {
    let root: number = -1;
    for (let j: number = 0; j < 4; ++j) {
      const vertex: number = pairs[i + j]!;
      if (!free[vertex]) continue;
      if (root < 0) root = vertex;
      else joinDisjointSet(parent, root, vertex);
    }
  }
  const groups: Set<number> = new Set();
  for (let v: number = 0; v < free.length; ++v)
    if (short[v]) groups.add(findDisjointSet(parent, v));
  for (let v: number = 0; v < free.length; ++v)
    if (free[v] && groups.has(findDisjointSet(parent, v))) shorten(v, slack);

  /** How much a pair lacks along the way between its solved places. */
  function residual(i: number, k: number): number {
    let lack: number = terms[k + 7]!;
    for (let axis: number = 0; axis < 3; ++axis) {
      let apart: number = 0;
      for (let j: number = 0; j < 4; ++j)
        apart += terms[k + j]! * moved[3 * pairs[i + j]! + axis]!;
      lack -= terms[k + 4 + axis]! * apart;
    }
    return lack;
  }

  /** Whether the moved features of a pair keep their distance and lie on their solved sides. */
  function keeps(face: boolean, a: number, b: number, c: number, d: number, k: number): boolean {
    const least: number = terms[k + 8]! - enough;
    const solved: number = terms[k + 8]! - terms[k + 7]!;
    const first: number = face ? ways[a]! : Math.max(ways[a]!, ways[b]!);
    const second: number = Math.max(face ? ways[b]! : 0, ways[c]!, ways[d]!);
    // The moves alone show that most pairs keep both.
    if (first + second <= solved - least) return true;
    const [p, q, r, s]: [number, number, number, number] = [3 * a, 3 * b, 3 * c, 3 * d];
    const squared: number = face
      ? closestPointOnTriangle(
          placed[p]!, placed[p + 1]!, placed[p + 2]!,
          placed[q]!, placed[q + 1]!, placed[q + 2]!,
          placed[r]!, placed[r + 1]!, placed[r + 2]!,
          placed[s]!, placed[s + 1]!, placed[s + 2]!,
          shares,
        )
      : closestPackedSegments(placed, p, q, placed, r, s, shares);
    if (least > 0 && squared < least * least) return false;
    // A feature that went through the other one lies on the wrong side of its nearest place.
    let along: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      const from: number = placed[p + axis]!;
      const way: number = face
        ? shares[0]! * (from - placed[q + axis]!) + shares[1]! * (from - placed[r + axis]!) +
          shares[2]! * (from - placed[s + axis]!)
        : from - placed[r + axis]! + shares[0]! * (placed[q + axis]! - from) -
          shares[1]! * (placed[s + axis]! - placed[r + axis]!);
      along += terms[k + 4 + axis]! * way;
    }
    return along >= -enough;
  }

  function lengthOf(vertex: number): number {
    return hypotBinary64(moved[3 * vertex]!, moved[3 * vertex + 1]!, moved[3 * vertex + 2]!);
  }

  function shorten(vertex: number, most: number): void {
    const length: number = lengthOf(vertex);
    if (length > most) contract(vertex, most / length);
  }

  function contract(vertex: number, scale: number): void {
    for (let axis: number = 0; axis < 3; ++axis) moved[3 * vertex + axis]! *= scale;
  }
}
