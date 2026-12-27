import type { IAutoMovieMesh } from "@automovie/interface";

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
  const slots: Int32Array = new Int32Array(joints.length).fill(-1);
  for (let v: number = 0; v < vertices; ++v) {
    const first: number = named.length;
    for (let at: number = starts[v]!; at < starts[v + 1]!; ++at) {
      const [a, b, c]: readonly [number, number, number] = faceOf(fans[at]!);
      if (isEven(a, b, c)) continue;
      for (const corner of [a, b, c])
        for (let k: number = corner * width; k < (corner + 1) * width; ++k) {
          const joint: number = boneIndices[k]!;
          if (weights[k] === 0 || slots[joint]! >= first) continue;
          slots[joint] = named.length;
          named.push(joint);
        }
    }
    ranges[2 * v] = first;
    ranges[2 * v + 1] = named.length - first;
  }
  if (named.length === 0) return undefined;
  for (let v: number = 0; v < vertices; ++v) {
    ranges[2 * v] = ranges[2 * smooth[v]!]!;
    ranges[2 * v + 1] = ranges[2 * smooth[v]! + 1]!;
  }
  return { ranges, joints: Int32Array.from(named), write };

  function write(positions: ArrayLike<number>, values: Float32Array): void {
    for (let v: number = 0; v < vertices; ++v)
      if (smooth[v] === v && ranges[2 * v + 1] !== 0)
        writeVertex(v, positions, values);
  }

  /** Write the slopes at one point: the sum over its faces, over their area. */
  function writeVertex(
    vertex: number,
    places: ArrayLike<number>,
    values: Float32Array,
  ): void {
    const first: number = ranges[2 * vertex]!;
    const end: number = first + ranges[2 * vertex + 1]!;
    for (let k: number = first; k < end; ++k) {
      slots[named[k]!] = k;
      values.fill(0, 4 * k, 4 * k + 3);
      values[4 * k + 3] = named[k]!;
    }
    let area: number = 0;
    for (let at: number = starts[vertex]!; at < starts[vertex + 1]!; ++at) {
      const [a, b, c]: readonly [number, number, number] = faceOf(fans[at]!);
      const px: number = places[3 * b]! - places[3 * a]!;
      const py: number = places[3 * b + 1]! - places[3 * a + 1]!;
      const pz: number = places[3 * b + 2]! - places[3 * a + 2]!;
      const qx: number = places[3 * c]! - places[3 * a]!;
      const qy: number = places[3 * c + 1]! - places[3 * a + 1]!;
      const qz: number = places[3 * c + 2]! - places[3 * a + 2]!;
      const nx: number = py * qz - pz * qy;
      const ny: number = pz * qx - px * qz;
      const nz: number = px * qy - py * qx;
      const double: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (double === 0) continue;
      area += double;
      if (isEven(a, b, c)) continue;
      // The slopes of the shares of `b` and `c` in the face, times twice its area.
      const bx: number = (qy * nz - qz * ny) / double;
      const by: number = (qz * nx - qx * nz) / double;
      const bz: number = (qx * ny - qy * nx) / double;
      const cx: number = (ny * pz - nz * py) / double;
      const cy: number = (nz * px - nx * pz) / double;
      const cz: number = (nx * py - ny * px) / double;
      add(a, -bx - cx, -by - cy, -bz - cz, values);
      add(b, bx, by, bz, values);
      add(c, cx, cy, cz, values);
    }
    if (area === 0) return;
    for (let k: number = first; k < end; ++k)
      for (let d: number = 4 *
        k; d < 4 * k + 3; ++d)
        values[d] = values[d]! / area;
  }

  /** Add a direction to the slope of each joint of a corner, by its weight. */
  function add(
    corner: number,
    x: number,
    y: number,
    z: number,
    values: Float32Array,
  ): void {
    for (let k: number = corner * width; k < (corner + 1) * width; ++k) {
      const weight: number = weights[k]!;
      if (weight === 0) continue;
      const to: number = 4 * slots[boneIndices[k]!]!;
      values[to] = values[to]! + weight * x;
      values[to + 1] = values[to + 1]! + weight * y;
      values[to + 2] = values[to + 2]! + weight * z;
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

  /** Whether the corners of a face have the same weights. */
  function isEven(a: number, b: number, c: number): boolean {
    for (let k: number = 0; k < width; ++k) {
      const own: number = a * width + k;
      for (const other of [b * width + k, c * width + k])
        if (
          weights[own] !== weights[other] ||
          (weights[own] !== 0 && boneIndices[own] !== boneIndices[other])
        )
          return false;
    }
    return true;
  }
}
