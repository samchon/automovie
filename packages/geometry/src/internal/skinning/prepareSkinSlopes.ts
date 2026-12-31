import type { IAutoMovieMesh } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISkinSlopeLayout } from "./ISkinSlopeLayout";
import { resolveSmoothVertices } from "./resolveSmoothVertices";

/**
 * Prepare how the weights of a skin change along its surface at rest.
 *
 * Where the weights change, the posed surface leans away from what the blend of
 * the joints makes of its rest normal, by the slope of each weight times the way
 * between the joints. The slope of a weight is constant in a face, and a vertex
 * takes the mean of its faces by their area, as its normal does. Copies of a point
 * that a texture seam split read the faces of all of them. A vertex whose faces
 * lie in one set of weights has no entries and costs nothing.
 *
 * @returns The layout, or `undefined` where no weight changes along the surface.
 * @reference Tarini, Panozzo and Sorkine-Hornung 2014, "Accurate and Efficient
 *   Lighting for Skinned Models": normals from the gradients of the weights.
 */
export function prepareSkinSlopes(
  mesh: Pick<
    IAutoMovieMesh,
    "positions" | "indices" | "normals" | "physicalVertices" | "skin"
  >,
): ISkinSlopeLayout | undefined {
  if (mesh.skin === null) return undefined;
  const { boneIndices, joints } = mesh.skin;
  const width: number = mesh.skin.influences ?? 4;
  const vertices: number = mesh.positions.length / 3;
  const weights: Float64Array = Float64Array.from(mesh.skin.weights);
  for (let at: number = 0; at < weights.length; at += width) {
    let sum: number = 0;
    for (let k: number = at; k < at + width; ++k) sum += weights[k]!;
    if (sum !== 0 && sum !== 1)
      for (let k: number = at; k < at + width; ++k)
        weights[k] = weights[k]! / sum;
  }
  // A repeated palette can list the same joints in different slots.
  // Compare aggregate shares before constructing seam and fan tables.
  if (vertices < 2) return undefined;
  let uniform = true;
  for (let v = 1; v < vertices && uniform; ++v) uniform = sameRow(0, v);
  if (uniform) return undefined;
  const smooth: Int32Array = resolveSmoothVertices(mesh);
  const corners: ArrayLike<number> = mesh.indices ??
    Int32Array.from({ length: vertices }, (_: unknown, v: number): number => v);

  // The corners at each point, by the first of its copies.
  const starts: Int32Array = new Int32Array(vertices + 1);
  for (let c: number = 0; c < corners.length; ++c)
    ++starts[smooth[corners[c]!]! + 1];
  for (let v: number = 0; v < vertices; ++v)
    starts[v +
    1] = starts[v +
    1]! + starts[v]!;
  const filled: Int32Array = starts.slice(0, vertices);
  const fans: Int32Array = new Int32Array(corners.length);
  for (let c: number = 0; c < corners.length; ++c)
    fans[filled[smooth[corners[c]!]!]!++] = c;

  const ranges: Float32Array = new Float32Array(2 * vertices);
  const named: number[] = [];
  const active: number[] = [];
  const varying = new Uint8Array(corners.length / 3);
  for (let at = 0; at < corners.length; at += 3) {
    const a = corners[at]!;
    if (!sameRow(a, corners[at + 1]!) || !sameRow(a, corners[at + 2]!)) varying[at / 3] = 1;
  }
  const slots: Int32Array = new Int32Array(joints.length).fill(-1);
  for (let v: number = 0; v < vertices; ++v) {
    const first: number = named.length;
    for (let at: number = starts[v]!; at < starts[v + 1]!; ++at) {
      const [a, b, c]: readonly [number, number, number] = faceOf(fans[at]!);
      if (!varying[Math.floor(fans[at]! / 3)]) continue;
      for (const corner of [a, b, c])
        for (let k: number = corner * width; k < (corner + 1) * width; ++k) {
          const joint: number = boneIndices[k]!;
          if (weights[k] === 0 || slots[joint]! >= first) continue;
          slots[joint] = named.length;
          named.push(joint);
        }
    }
    if (named.length > first) active.push(v);
    ranges[2 * v] = first;
    ranges[2 * v + 1] = named.length - first;
  }
  if (named.length === 0) return undefined;
  for (let v: number = 0; v < vertices; ++v) {
    ranges[2 * v] = ranges[2 * smooth[v]!]!;
    ranges[2 * v + 1] = ranges[2 * smooth[v]! + 1]!;
  }
  const sums = new Float64Array(3 * joints.length);
  return { ranges, joints: Int32Array.from(named), write, spread };

  function write(positions: ArrayLike<number>, values: Float32Array): void {
    for (const vertex of active) {
      const first: number = ranges[2 * vertex]!;
      const count: number = ranges[2 * vertex + 1]!;
      const area: number = sumVertex(vertex, positions);
      for (let k: number = 0; k < count; ++k) {
        const to: number = 4 * (first + k);
        for (let d: number = 0; d < 3; ++d)
          values[to + d] = area === 0 ? 0 : sums[3 * k + d]! / area;
        values[to + 3] = named[first + k]!;
      }
    }
  }

  function spread(positions: ArrayLike<number>): number {
    let greatest: number = 0;
    // Round once to the same coordinates the consumer reads from write().
    const mean: Float32Array = new Float32Array(sums.length);
    for (const vertex of active) {
      const count: number = 3 * ranges[2 * vertex + 1]!;
      const area: number = sumVertex(vertex, positions);
      if (area === 0) continue;
      for (let k: number = 0; k < count; ++k) mean[k] = sums[k]! / area;
      for (let at: number = starts[vertex]!; at < starts[vertex + 1]!; ++at) {
        sums.fill(0, 0, count);
        const own: number = addFace(fans[at]!, positions);
        if (own === 0) continue;
        let apart: number = 0;
        for (let k: number = 0; k < count; k += 3)
          apart += hypotBinary64(
            sums[k]! / own - mean[k]!,
            sums[k + 1]! / own - mean[k + 1]!,
            sums[k + 2]! / own - mean[k + 2]!,
          );
        greatest = Math.max(greatest, apart);
      }
    }
    return greatest;
  }

  /** Sum the slopes over the faces at one point, each times twice its area, and return twice the whole area. */
  function sumVertex(vertex: number, places: ArrayLike<number>): number {
    const first: number = ranges[2 * vertex]!;
    const count: number = ranges[2 * vertex + 1]!;
    for (let k: number = 0; k < count; ++k) slots[named[first + k]!] = k;
    sums.fill(0, 0, 3 * count);
    let area: number = 0;
    for (let at: number = starts[vertex]!; at < starts[vertex + 1]!; ++at)
      area += addFace(fans[at]!, places);
    return area;
  }

  /** Add the slopes in the face of a corner, times twice its area, and return twice its area. */
  function addFace(corner: number, places: ArrayLike<number>): number {
    const [a, b, c]: readonly [number, number, number] = faceOf(corner);
    const px: number = places[3 * b]! - places[3 * a]!;
    const py: number = places[3 * b + 1]! - places[3 * a + 1]!;
    const pz: number = places[3 * b + 2]! - places[3 * a + 2]!;
    const qx: number = places[3 * c]! - places[3 * a]!;
    const qy: number = places[3 * c + 1]! - places[3 * a + 1]!;
    const qz: number = places[3 * c + 2]! - places[3 * a + 2]!;
    const nx: number = py * qz - pz * qy;
    const ny: number = pz * qx - px * qz;
    const nz: number = px * qy - py * qx;
    const double = hypotBinary64(nx, ny, nz);
    if (double === 0 || !varying[Math.floor(corner / 3)]) return double;
    // The slopes of the shares of `b` and `c` in the face, times twice its area.
    const bx: number = (qy * nz - qz * ny) / double;
    const by: number = (qz * nx - qx * nz) / double;
    const bz: number = (qx * ny - qy * nx) / double;
    const cx: number = (ny * pz - nz * py) / double;
    const cy: number = (nz * px - nx * pz) / double;
    const cz: number = (nx * py - ny * px) / double;
    add(a, -bx - cx, -by - cy, -bz - cz);
    add(b, bx, by, bz);
    add(c, cx, cy, cz);
    return double;
  }

  /** Add a direction to the slope of each joint of a corner, by its weight. */
  function add(
    corner: number,
    x: number,
    y: number,
    z: number,
  ): void {
    for (let k: number = corner * width; k < (corner + 1) * width; ++k) {
      const weight: number = weights[k]!;
      if (weight === 0) continue;
      const to = 3 * slots[boneIndices[k]!]!;
      sums[to] = sums[to]! + weight * x;
      sums[to + 1] = sums[to + 1]! + weight * y;
      sums[to + 2] = sums[to + 2]! + weight * z;
    }
  }

  /** The vertices of a corner's face, from the corner on. */
  function faceOf(corner: number): readonly [number, number, number] {
    const place: number = corner % 3;
    const face: number = corner - place;
    return [
      corners[corner]!,
      corners[face + ((place + 1) % 3)]!,
      corners[face + ((place + 2) % 3)]!,
    ];
  }

  /**
   * Whether two vertices give every joint the same share.
   *
   * Storing a row at another scale, dividing it by its sum and adding a joint's slots together round
   * a share by at most `width` times `Number.EPSILON`, so two equal shares lie within twice that.
   */
  function sameRow(a: number, b: number): boolean {
    const i = a * width, j = b * width;
    let k = 0;
    while (k < width && weights[i + k] === weights[j + k] &&
      (!weights[i + k] || boneIndices[i + k] === boneIndices[j + k])) ++k;
    if (k === width) return true;
    for (let t = 0; t < 2 * width; ++t) {
      const at = t < width ? i + t : j + t - width;
      if (!weights[at]) continue;
      const joint = boneIndices[at]!;
      let first = 0, second = 0;
      for (let s = 0; s < width; ++s) {
        if (boneIndices[i + s] === joint) first += weights[i + s]!;
        if (boneIndices[j + s] === joint) second += weights[j + s]!;
      }
      if (Math.abs(first - second) > 2 * width * Number.EPSILON) return false;
    }
    return true;
  }
}
