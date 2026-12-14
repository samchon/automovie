import type {
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/**
 * Interpolate registered body samples with Wendland's (1995) compact C2
 * positive-definite radial kernel `(1 - d / R)^4 (4 d / R + 1)` over the 32
 * nearest donors. Unlike modified Shepard's `1 / d^2` weights, Wendland C2
 * has finite value at every donor, avoiding flat donor plateaus and steep
 * inter-ring cliffs on coarse donor meshes while remaining strictly
 * nonnegative and C2 smooth to zero at the continuous radius `R` (the 33rd
 * nearest distance). Coincident donors within 1 nm still reproduce the source
 * row exactly.
 *
 * A balanced k-d tree splits the longest extent at its median. Visit the
 * farther child only if its half space meets the current search ball.
 * Construction owns the tree and a reusable ordered distance buffer.
 *
 * @param positions Registered HM08 xyz triples in metres.
 * @param add Accumulate a fraction of one source row into the destination.
 * @param affinity Directional support of a donor for the destination normal.
 * @returns A synchronous reader that leaves the row empty without support.
 */
export function prepareHumanBodyWeightSamples(
  positions: readonly number[],
  add: (row: Map<AutoMovieSkinJoint, number>, vertex: number, share: number) => void,
  affinity: (vertex: number, normal: AutoMovieVector3Tuple) => number,
): (
  point: AutoMovieVector3Tuple,
  row: Map<AutoMovieSkinJoint, number>,
  normal: AutoMovieVector3Tuple,
) => void {
  const count: number = positions.length / 3;
  const axis: Uint8Array = new Uint8Array(count);
  const children: Int32Array = new Int32Array(2 * count);
  function build(vertices: number[]): number {
    if (vertices.length === 0) return -1;
    let split: number = 0;
    let span: number = -1;
    for (let d: number = 0; d < 3; ++d) {
      let low: number = Infinity;
      let high: number = -Infinity;
      for (const v of vertices) {
        const value: number = positions[3 * v + d]!;
        low = Math.min(low, value);
        high = Math.max(high, value);
      }
      if (high - low > span) {
        span = high - low;
        split = d;
      }
    }
    vertices.sort(
      (a: number, b: number): number => positions[3 * a + split]! - positions[3 * b + split]!,
    );
    const middle: number = vertices.length >>> 1;
    const vertex: number = vertices[middle]!;
    axis[vertex] = split;
    children[2 * vertex] = build(vertices.slice(0, middle));
    children[2 * vertex + 1] = build(vertices.slice(middle + 1));
    return vertex;
  }
  const root: number = build(
    Array.from({ length: count }, (_, i: number): number => i),
  );
  const limit: number = Math.min(32, count - 1);
  const ids: Int32Array = new Int32Array(limit + 1);
  const distances: Float64Array = new Float64Array(limit + 1);
  function visit(point: AutoMovieVector3Tuple, vertex: number): void {
    if (vertex < 0) return;
    const offset: number = 3 * vertex;
    const x: number = point[0] - positions[offset]!;
    const y: number = point[1] - positions[offset + 1]!;
    const z: number = point[2] - positions[offset + 2]!;
    const squared: number = x * x + y * y + z * z;
    if (squared < distances[limit]!) {
      let at: number = limit;
      while (at > 0 && distances[at - 1]! > squared) {
        distances[at] = distances[at - 1]!;
        ids[at] = ids[at - 1]!;
        --at;
      }
      distances[at] = squared;
      ids[at] = vertex;
    }
    const delta: number = axis[vertex] === 0 ? x : axis[vertex] === 1 ? y : z;
    const near: number = delta < 0 ? 0 : 1;
    visit(point, children[2 * vertex + near]!);
    if (delta * delta < distances[limit]!)
      visit(point, children[2 * vertex + 1 - near]!);
  }
  return (
    point: AutoMovieVector3Tuple,
    row: Map<AutoMovieSkinJoint, number>,
    normal: AutoMovieVector3Tuple,
  ): void => {
    distances.fill(Infinity);
    visit(point, root);
    // The face binding uses the same squared one-nanometre coincidence test.
    const coincident: boolean = distances[0]! <= 1e-18;
    // A tie across the entire support leaves all donors at the cutoff.
    // Their spatial factors are equal by symmetry. Keep the directional
    // factors even then, and never substitute an opposite-facing row.
    const uniform: boolean = coincident || distances[0] === distances[limit];
    let used: number = uniform ? ids.length : limit;
    if (coincident) {
      used = 1;
      while (used < ids.length && distances[used]! <= 1e-18) ++used;
    }
    const radius: number = uniform ? 0 : Math.sqrt(distances[limit]!);
    let sum: number = 0;
    for (let i: number = 0; i < used; ++i) {
      let weight: number = affinity(ids[i]!, normal);
      if (!uniform && weight > 0) {
        const ratio: number = Math.sqrt(distances[i]!) / radius;
        const complement: number = 1 - ratio;
        const complement2: number = complement * complement;
        weight *= complement2 * complement2 * (4 * ratio + 1);
      }
      distances[i] = weight;
      sum += weight;
    }
    if (sum === 0) return;
    for (let i: number = 0; i < used; ++i)
      if (distances[i]! > 0) add(row, ids[i]!, distances[i]! / sum);
  };
}
