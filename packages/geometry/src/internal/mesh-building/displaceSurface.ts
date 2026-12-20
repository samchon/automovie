import type {
  IAutoMovieDisplaceSurface,
  IAutoMovieSubdivisionSurface,
} from "@automovie/interface";

export function displaceSurface(
  props: IAutoMovieDisplaceSurface.IProps,
): IAutoMovieSubdivisionSurface {
  const { surface, heights }: typeof props = props;
  const vertices: number = surface.limitPositions.length / 3;
  if (heights.length !== vertices)
    throw new Error(`displacement needs ${vertices} heights, one per vertex`);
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
  for (let v: number = 0; v < vertices; ++v) {
    const h: number = heights[v]!;
    if (h === 0) continue;
    const x: number = direction[3 * v]!;
    const y: number = direction[3 * v + 1]!;
    const z: number = direction[3 * v + 2]!;
    const scale: number = h / Math.hypot(x, y, z);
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
  const normals: number[] = surface.normals.slice();
  for (let n: number = 0; n < normalCount; ++n) {
    const mx: number = before[3 * n]!;
    const my: number = before[3 * n + 1]!;
    const mz: number = before[3 * n + 2]!;
    const dx: number = after[3 * n]!;
    const dy: number = after[3 * n + 1]!;
    const dz: number = after[3 * n + 2]!;
    if (mx === dx && my === dy && mz === dz) continue;
    if (mx * dx + my * dy + mz * dz <= 0)
      throw new Error(`displacement turns the surface over at normal ${n}`);
    const m: number = Math.hypot(mx, my, mz);
    const d: number = Math.hypot(dx, dy, dz);
    const x: number = surface.normals[3 * n]! + dx / d - mx / m;
    const y: number = surface.normals[3 * n + 1]! + dy / d - my / m;
    const z: number = surface.normals[3 * n + 2]! + dz / d - mz / m;
    const length: number = Math.hypot(x, y, z);
    if (length <= 0)
      throw new Error(`displacement turns the surface over at normal ${n}`);
    normals[3 * n] = x / length;
    normals[3 * n + 1] = y / length;
    normals[3 * n + 2] = z / length;
  }
  return { ...surface, positions, limitPositions, normals };
}
