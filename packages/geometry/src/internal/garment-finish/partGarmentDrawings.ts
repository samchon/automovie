import { hypotBinary64 } from "../binary64/binary64Operations";
import { closestPackedSegments } from "../segment-geometry/closestPackedSegments";
import { upperSum } from "../shape-separation/upperSum";
import type { IGarmentDrawing } from "./IGarmentDrawing";
import { limitGarmentBends } from "./limitGarmentBends";
import { prepareGarmentBoxes } from "./prepareGarmentBoxes";
import { prepareGarmentWitness } from "./prepareGarmentWitness";

/**
 * Keep bent cloths on the side of each other on which their solved cloths lie.
 *
 * Bending moves two cloths by different ways, and more than the gap between them where their
 * faces are large. The flat faces of solved cloths do not cross. Two faces that do not cross are
 * nearest to each other at a point of one or at an edge of each. So a point and a face, or two
 * edges, that lie near each other there state the side and the distance: bending may bring them
 * no nearer than half of both thicknesses, or than they were. A pair that is too near moves its
 * bent points alone, each by its share. The solved points stay. The unbent cloth is feasible, and
 * bent points of a pair that stays too near go back toward it.
 *
 * At a free edge all its plies count toward another cloth, because the lip reaches as deep as
 * half of them. Toward its own cloth an edge keeps the thickness of one, as its plies are that
 * cloth, turned in.
 *
 * Faces of one cloth that share a point meet there and have no distance to keep. A point beside
 * them counts only where it is nearest to the inside of a face or lies farther than the
 * thickness, and two edges that a third one joins only where they lie farther than it.
 *
 * @param cloths The cloths, each with the metres of its thickness.
 * @param tolerance Metres by which a pair may stay too near, beside the rounding of the moves.
 * @returns A function that moves the bent points of the placed cloths in place.
 */
export function partGarmentDrawings(
  cloths: readonly (Pick<IGarmentDrawing, "surface" | "solved" | "stacks"> & {
    readonly thickness: number;
  })[],
  tolerance: number,
): (
  placed: readonly { readonly flat: Float64Array; readonly bent: Float64Array }[],
) => void {
  const starts: number[] = [];
  let count: number = 0;
  for (const { surface } of cloths) {
    starts.push(count);
    count += surface.count;
  }
  const faces: Uint32Array = Uint32Array.from(
    cloths.flatMap(({ surface: { points, indices } }, i) =>
      indices.map((vertex) => starts[i]! + points[vertex]!),
    ),
  );
  /** Half of what lies at each point, its cloth, and whether bending moves it. */
  const halves: Float64Array = new Float64Array(count);
  const clothOf: Int32Array = new Int32Array(count);
  const free: Uint8Array = new Uint8Array(count);
  for (const [i, { surface, solved, stacks, thickness }] of cloths.entries()) {
    halves.fill(thickness / 2, starts[i]!, starts[i]! + surface.count);
    for (const [point, plies] of stacks) halves[starts[i]! + point] = plies * thickness / 2;
    clothOf.fill(i, starts[i]!, starts[i]! + surface.count);
    free.fill(1, starts[i]! + solved, starts[i]! + surface.count);
  }
  /** The points that an edge joins to each point. */
  const incident: Set<number>[] = Array.from(
    { length: count },
    () => new Set(),
  );
  /** The two points of each edge, once for all faces beside it. */
  const edges: number[] = [];
  for (let i: number = 0; i < faces.length; i += 3)
    for (let k: number = 0; k < 3; ++k) {
      const a: number = faces[i + k]!;
      const b: number = faces[i + (k + 1) % 3]!;
      if (a === b || incident[a]!.has(b)) continue;
      incident[a]!.add(b);
      incident[b]!.add(a);
      edges.push(a, b);
    }
  const weights: Float64Array = new Float64Array(3);
  const normal: Float64Array = new Float64Array(3);
  const measure: ReturnType<typeof prepareGarmentWitness> = prepareGarmentWitness(weights, normal);
  const flat: Float64Array = new Float64Array(3 * count);
  const moved: Float64Array = new Float64Array(3 * count);
  const reach: Float64Array = new Float64Array(count);
  const radii: Float64Array = new Float64Array(count);
  const pairs: number[] = [];
  const terms: number[] = [];
  const found: number[] = [];
  const query: Float64Array = new Float64Array(6);
  let trees: Record<"points" | "edges", ReturnType<typeof prepareGarmentBoxes>> | undefined;

  return (placed) => {
    if (count === 0 || faces.length === 0) return;
    for (const [i, one] of placed.entries()) {
      flat.set(one.flat, 3 * starts[i]!);
      for (let k: number = 0; k < one.flat.length; ++k)
        moved[3 * starts[i]! + k] = one.bent[k]! - one.flat[k]!;
    }
    // How far bending moves each point, and the farthest of all.
    let farthest: number = 0;
    for (let v: number = 0; v < count; ++v) {
      const way: number = hypotBinary64(moved[3 * v]!, moved[3 * v + 1]!, moved[3 * v + 2]!);
      reach[v] = way;
      // Include rounding of the norm and a possible contraction to the same ball.
      const margin: number = way === 0 ? 0 : 8 * (Number.EPSILON * way + Number.MIN_VALUE);
      radii[v] = upperSum(halves[v]!, upperSum(way, margin));
      if (way > farthest) farthest = way;
    }
    if (!farthest) return;

    trees ??= { points: prepareGarmentBoxes(count), edges: prepareGarmentBoxes(edges.length / 2) };
    for (let v: number = 0; v < count; ++v) enclose(trees.points.boxes, 6 * v, v, v, v);
    trees.points.fit();
    for (let i: number = 0; i < edges.length; i += 2)
      enclose(trees.edges.boxes, 3 * i, edges[i]!, edges[i + 1]!, edges[i + 1]!);
    trees.edges.fit();

    pairs.length = 0;
    terms.length = 0;
    for (let i: number = 0; i < faces.length; i += 3) {
      const a: number = faces[i]!;
      const b: number = faces[i + 1]!;
      const c: number = faces[i + 2]!;
      enclose(query, 0, a, b, c);
      trees.points.meet(query, found);
      for (const v of found) {
        if (v === a || v === b || v === c) continue;
        if (!free[v] && !free[a] && !free[b] && !free[c]) continue;
        const near: number = clothOf[a] === clothOf[v]
          ? cloths[clothOf[a]!]!.thickness
          : Math.max(halves[a]!, halves[b]!, halves[c]!) + halves[v]!;
        const far: number = upperSum(Math.max(radii[a]!, radii[b]!, radii[c]!), radii[v]!);
        const distance: number = measure(
          flat, 3 * v, 3 * a, 3 * b, 3 * c, near, far, beside(v, a) || beside(v, b) || beside(v, c),
        );
        if (distance === 0) continue;
        pairs.push(v, a, b, c);
        terms.push(1, -weights[0]!, -weights[1]!, -weights[2]!);
        state(distance, near);
      }
    }
    const points: number = pairs.length;
    for (let i: number = 0; i < edges.length; i += 2) {
      const a: number = edges[i]!;
      const b: number = edges[i + 1]!;
      query.set(trees.edges.boxes.subarray(3 * i, 3 * i + 6));
      trees.edges.meet(query, found);
      for (const other of found) {
        if (2 * other <= i) continue;
        const c: number = edges[2 * other]!;
        const d: number = edges[2 * other + 1]!;
        if (a === c || a === d || b === c || b === d) continue;
        if (!free[a] && !free[b] && !free[c] && !free[d]) continue;
        const squared: number = closestPackedSegments(flat, 3 * a, 3 * b, flat, 3 * c, 3 * d, weights);
        const far: number = upperSum(Math.max(radii[a]!, radii[b]!), Math.max(radii[c]!, radii[d]!));
        // Edges that touch have no side.
        if (squared === 0 || squared > far * far) continue;
        const near: number = clothOf[a] === clothOf[c]
          ? cloths[clothOf[a]!]!.thickness
          : Math.max(halves[a]!, halves[b]!) + Math.max(halves[c]!, halves[d]!);
        const distance: number = Math.sqrt(squared);
        if (distance <= near && (beside(a, c) || beside(a, d) || beside(b, c) || beside(b, d)))
          continue;
        const s: number = weights[0]!;
        const t: number = weights[1]!;
        for (let k: number = 0; k < 3; ++k) {
          const [p, q]: [number, number] = [flat[3 * a + k]!, flat[3 * c + k]!];
          normal[k] = (p - q + s * (flat[3 * b + k]! - p) - t * (flat[3 * d + k]! - q)) / distance;
        }
        pairs.push(a, b, c, d);
        terms.push(1 - s, s, t - 1, -t);
        state(distance, near);
      }
    }

    if (!pairs.length) return;
    limitGarmentBends({ flat, moved, free, reach, pairs, faces: points, terms, farthest, tolerance });
    for (const [i, one] of placed.entries())
      for (let k: number = 3 * cloths[i]!.solved; k < one.bent.length; ++k)
        one.bent[k] = one.flat[k]! + moved[3 * starts[i]! + k]!;
  };

  function beside(v: number, w: number): boolean {
    return incident[v]!.has(w);
  }

  /** Write the box of three points with all that bending and half of the cloth can reach. */
  function enclose(boxes: Float64Array, at: number, a: number, b: number, c: number): void {
    const radius: number = Math.max(radii[a]!, radii[b]!, radii[c]!);
    for (let k: number = 0; k < 3; ++k) {
      const x: number = flat[3 * a + k]!;
      const y: number = flat[3 * b + k]!;
      const z: number = flat[3 * c + k]!;
      boxes[at + k] = -upperSum(-Math.min(x, y, z), radius);
      boxes[at + 3 + k] = upperSum(Math.max(x, y, z), radius);
    }
  }

  /** Complete the terms of a pair with its direction and the distance that it has to keep. */
  function state(distance: number, near: number): void {
    const kept: number = Math.min(distance, near);
    terms.push(normal[0]!, normal[1]!, normal[2]!, kept - distance, kept);
  }
}
