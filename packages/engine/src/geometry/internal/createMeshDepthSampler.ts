import type {
  IAutoMovieCreateMeshDepthSampler,
  IAutoMovieMesh,
} from "@automovie/interface";

import { overflowsBinary64 } from "../../math/internal/overflowsBinary64";
import { triangleIndicesOf } from "./triangleIndicesOf";

/*
 * Index a resident mesh for repeated axis-aligned depth queries.
 *
 * The returned sampler takes a point `(u, v)` in the plane perpendicular to
 * `axis` and answers the smallest and largest depth along `axis` at which a
 * triangle covers it, or `null` when none does. The query plane is Y/Z for
 * depth X, Z/X for depth Y and X/Y for depth Z, in the mesh-local metre frame.
 * An open surface may return equal depths, winding does not matter, and a point
 * on a shared edge belongs to both neighbours. A triangle whose projection has
 * zero area, one parallel to the query axis, is skipped, so the sampler reports
 * a surface envelope and not a closed-volume test.
 *
 * The mesh is copied into the index at creation, so later caller mutations
 * never change an answer. Creation throws on a malformed index buffer or on
 * projected area or extent arithmetic that overflows; a query throws on
 * unrepresentable interpolation or depth.
 * Parameter mesh: Resident surface, snapshotted.
 * Parameter axis: Depth axis.
 * Returns: The depth query.
 */
export function createMeshDepthSampler(
  mesh: IAutoMovieMesh,
  axis: "x" | "y" | "z",
): IAutoMovieCreateMeshDepthSampler.IResult {
  const axes: readonly number[] = { x: [1, 2, 0], y: [2, 0, 1], z: [0, 1, 2] }[
    axis
  ];
  const indices: number[] = triangleIndicesOf(mesh, "Depth sampling");
  const triangles: IProjectedTriangle[] = [];
  let minU: number = Infinity;
  let minV: number = Infinity;
  let maxU: number = -Infinity;
  let maxV: number = -Infinity;
  // Plain loops: a callback reading `mesh` would keep the caller's mesh alive
  // in the returned sampler's closure context.
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number[] = [];
    const b: number[] = [];
    const c: number[] = [];
    for (const component of axes) {
      a.push(mesh.positions[3 * indices[i]! + component]!);
      b.push(mesh.positions[3 * indices[i + 1]! + component]!);
      c.push(mesh.positions[3 * indices[i + 2]! + component]!);
    }
    // Differences and products of finite corners can overflow binary64.
    const edges: readonly number[] = [
      b[0]! - a[0]!,
      c[1]! - a[1]!,
      b[1]! - a[1]!,
      c[0]! - a[0]!,
    ];
    const first: number = edges[0]! * edges[1]!;
    const second: number = edges[2]! * edges[3]!;
    const area: number = first - second;
    // Detects overflow of this code's own projected area, not an invalid
    // input, at each operation before infinities can meet.
    if (
      edges.some(overflowsBinary64) ||
      overflowsBinary64(first) ||
      overflowsBinary64(second) ||
      overflowsBinary64(area)
    )
      throw new Error("Projected triangle arithmetic must remain finite.");
    if (area === 0) continue;
    triangles.push({ a, b, c, area });
    minU = Math.min(minU, a[0]!, b[0]!, c[0]!);
    maxU = Math.max(maxU, a[0]!, b[0]!, c[0]!);
    minV = Math.min(minV, a[1]!, b[1]!, c[1]!);
    maxV = Math.max(maxV, a[1]!, b[1]!, c[1]!);
  }
  // Detects overflow of this code's own extent differences, not an invalid
  // input.
  if (
    triangles.length !== 0 &&
    (maxU - minU === Infinity || maxV - minV === Infinity)
  )
    throw new Error("Projected mesh extent must remain finite.");
  const resolution: number = 32;
  function cellU(u: number): number {
    return Math.min(
      resolution - 1,
      Math.floor(resolution * ((u - minU) / (maxU - minU))),
    );
  }
  function cellV(v: number): number {
    return Math.min(
      resolution - 1,
      Math.floor(resolution * ((v - minV) / (maxV - minV))),
    );
  }
  const bins: Map<number, IProjectedTriangle[]> = new Map();
  for (const triangle of triangles) {
    const { a, b, c } = triangle;
    for (
      let u: number = cellU(Math.min(a[0]!, b[0]!, c[0]!));
      u <= cellU(Math.max(a[0]!, b[0]!, c[0]!));
      u++
    )
      for (
        let v: number = cellV(Math.min(a[1]!, b[1]!, c[1]!));
        v <= cellV(Math.max(a[1]!, b[1]!, c[1]!));
        v++
      ) {
        const key: number = u * resolution + v;
        const bin: IProjectedTriangle[] | undefined = bins.get(key);
        if (bin === undefined) bins.set(key, [triangle]);
        else bin.push(triangle);
      }
  }
  return (
    u: number,
    v: number,
  ): IAutoMovieCreateMeshDepthSampler.IDepthRange | null => {
    if (u < minU || u > maxU || v < minV || v > maxV) return null;
    let minimum: number = Infinity;
    let maximum: number = -Infinity;
    for (const { a, b, c, area } of bins.get(
      cellU(u) * resolution + cellV(v),
    ) ?? []) {
      // Coordinate differences stay inside the finite projected extent.
      const products: readonly number[] = [
        (u - a[0]!) * (c[1]! - a[1]!),
        (v - a[1]!) * (c[0]! - a[0]!),
        (b[0]! - a[0]!) * (v - a[1]!),
        (b[1]! - a[1]!) * (u - a[0]!),
      ];
      // Detects overflow of this code's own barycentric products, not an
      // invalid input, before opposite infinities can meet.
      if (products.some(overflowsBinary64))
        throw new Error("Projected depth interpolation must remain finite.");
      const beta: number = (products[0]! - products[1]!) / area;
      const gamma: number = (products[2]! - products[3]!) / area;
      // Detects overflow of this code's own barycentric weights, not an
      // invalid input.
      if (overflowsBinary64(beta) || overflowsBinary64(gamma))
        throw new Error("Projected depth interpolation must remain finite.");
      const sum: number = beta + gamma;
      if (beta < -1e-10 || gamma < -1e-10 || sum > 1 + 1e-10) continue;
      const terms: readonly number[] = [
        a[2]! * (1 - beta - gamma),
        b[2]! * beta,
        c[2]! * gamma,
      ];
      const depth: number = terms[0]! + terms[1]! + terms[2]!;
      // Detects overflow of this code's own interpolation, not an invalid
      // input, including a term that overflowed before the sum.
      if (terms.some(overflowsBinary64) || overflowsBinary64(depth))
        throw new Error("Interpolated surface depth must remain finite.");
      minimum = Math.min(minimum, depth);
      maximum = Math.max(maximum, depth);
    }
    return minimum === Infinity ? null : { minimum, maximum };
  };
}

/*
 * One triangle projected to the query plane, with depth as its third value.
 */
interface IProjectedTriangle {
  /*
   * First corner as `[u, v, depth]`.
   */
  a: number[];

  /*
   * Second corner as `[u, v, depth]`.
   */
  b: number[];

  /*
   * Third corner as `[u, v, depth]`.
   */
  c: number[];

  /*
   * Twice the signed projected area, nonzero.
   */
  area: number;
}
