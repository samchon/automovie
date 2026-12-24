import type {
  IAutoMovieDisplaceSurface,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSubdivisionSurface,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { missGeometry } from "../geometry-result/missGeometry";

export function displaceSurface(
  props: IAutoMovieDisplaceSurface.IProps,
): IAutoMovieResult<IAutoMovieSubdivisionSurface, IAutoMovieGeometryError> {
  const { surface, heights }: typeof props = props;
  const errors: IAutoMovieGeometryError[] = [];
  const vertices: number = surface.limitPositions.length / 3;
  if (heights.length !== vertices)
    errors.push(
      missGeometry("surface", `displacement needs ${vertices} heights, one per vertex`, {
        path: "$input.heights",
        value: heights.length,
        expected: "One height for each vertex; a vertex without one stays in place.",
        fix: "State one height for each vertex of the surface.",
      }),
    );
  const normalCount: number = surface.normals.length / 3;
  // each vertex's direction: the sum of its distinct normals, normalized
  const counted: Int32Array = new Int32Array(normalCount).fill(-1);
  const direction: Float64Array = new Float64Array(3 * vertices);
  for (let c: number = 0; c < surface.faces.length; ++c) {
    const v: number = surface.faces[c]!;
    const n: number = surface.normalFaces[c]!;
    if (counted[n] === v) continue;
    counted[n] = v;
    for (let a: number = 0; a < 3; ++a)
      direction[3 * v + a]! += surface.normals[3 * n + a]!;
  }
  const limitPositions: number[] = surface.limitPositions.slice();
  const positions: number[] = surface.positions.slice();
  // Vertices whose normals add up to nothing, so no direction is outward.
  const still: number[] = [];
  for (let v: number = 0; v < vertices; ++v) {
    const h: number = heights[v] ?? 0;
    if (h === 0) continue;
    const x: number = direction[3 * v]!;
    const y: number = direction[3 * v + 1]!;
    const z: number = direction[3 * v + 2]!;
    const long: number = hypotBinary64(x, y, z);
    if (long === 0) {
      still.push(v);
      continue;
    }
    const scale: number = h / long;
    for (let a: number = 0; a < 3; ++a) {
      const step: number = direction[3 * v + a]! * scale;
      limitPositions[3 * v + a]! += step;
      positions[3 * v + a]! += step;
    }
  }
  // area vectors of the quads around each normal, before and after
  const before: Float64Array = new Float64Array(3 * normalCount);
  const after: Float64Array = new Float64Array(3 * normalCount);
  const initial: Float64Array = new Float64Array(3);
  const displaced: Float64Array = new Float64Array(3);
  function area(
    points: readonly number[],
    p0: number,
    p1: number,
    p2: number,
    p3: number,
    out: Float64Array,
  ): void {
    const ax: number = points[p2]! - points[p0]!;
    const ay: number = points[p2 + 1]! - points[p0 + 1]!;
    const az: number = points[p2 + 2]! - points[p0 + 2]!;
    const bx: number = points[p3]! - points[p1]!;
    const by: number = points[p3 + 1]! - points[p1 + 1]!;
    const bz: number = points[p3 + 2]! - points[p1 + 2]!;
    out[0] = ay * bz - az * by;
    out[1] = az * bx - ax * bz;
    out[2] = ax * by - ay * bx;
  }
  for (let f: number = 0; f < surface.faces.length; f += 4) {
    const p0: number = 3 * surface.faces[f]!;
    const p1: number = 3 * surface.faces[f + 1]!;
    const p2: number = 3 * surface.faces[f + 2]!;
    const p3: number = 3 * surface.faces[f + 3]!;
    area(surface.limitPositions, p0, p1, p2, p3, initial);
    area(limitPositions, p0, p1, p2, p3, displaced);
    for (let k: number = 0; k < 4; ++k) {
      const n: number = 3 * surface.normalFaces[f + k]!;
      for (let axis: number = 0; axis < 3; ++axis)
        before[n + axis]! += initial[axis]!;
      for (let axis: number = 0; axis < 3; ++axis)
        after[n + axis]! += displaced[axis]!;
    }
  }
  if (still.length !== 0)
    errors.push(
      missGeometry(
        "surface",
        `the normals at ${still.length} vertices, the first of them ${still[0]}, cancel out; these vertices stay in place`,
        { path: "$input.surface.normals", value: still },
      ),
    );
  const normals: number[] = surface.normals.slice();
  // Normals whose quads the displacement turns over or presses flat.
  const turned: number[] = [];
  for (let n: number = 0; n < normalCount; ++n) {
    const mx: number = before[3 * n]!;
    const my: number = before[3 * n + 1]!;
    const mz: number = before[3 * n + 2]!;
    const dx: number = after[3 * n]!;
    const dy: number = after[3 * n + 1]!;
    const dz: number = after[3 * n + 2]!;
    if (mx === dx && my === dy && mz === dz) continue;
    const m: number = hypotBinary64(mx, my, mz);
    const d: number = hypotBinary64(dx, dy, dz);
    if (mx * dx + my * dy + mz * dz > 0) {
      const x: number = surface.normals[3 * n]! + dx / d - mx / m;
      const y: number = surface.normals[3 * n + 1]! + dy / d - my / m;
      const z: number = surface.normals[3 * n + 2]! + dz / d - mz / m;
      const length: number = hypotBinary64(x, y, z);
      if (length > 0) {
        normals[3 * n] = x / length;
        normals[3 * n + 1] = y / length;
        normals[3 * n + 2] = z / length;
        continue;
      }
    }
    // The change of a normal means nothing here. The normal is that of the
    // displaced quads, or stays where they have no area.
    turned.push(n);
    if (d === 0) continue;
    normals[3 * n] = dx / d;
    normals[3 * n + 1] = dy / d;
    normals[3 * n + 2] = dz / d;
  }
  if (turned.length !== 0)
    errors.push(
      missGeometry(
        "surface",
        `displacement turns the surface over at ${turned.length} normals, the first of them ${turned[0]}`,
        {
          path: "$input.heights",
          value: turned,
          expected: "Heights that keep the quads around every normal on their side.",
          fix: "Lower the heights there, or divide the surface finer.",
        },
      ),
    );
  const value: IAutoMovieSubdivisionSurface = {
    ...surface,
    positions,
    limitPositions,
    normals,
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}
