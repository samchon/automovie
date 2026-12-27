import type { AutoMovieVector3Tuple as Vector } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * Give every vertex on a crease the mean of the faces around it, by their area.
 *
 * The surface has two normals on a crease. The mean keeps shading from jumping
 * from one side to the other. If the larger side would turn the mean
 * against or tangent to the smaller, bisect the supporting directions instead.
 *
 * @param contour Its normals change in place. `faces` holds at least every face
 *   with a vertex on a crease.
 */
export function faceLoftCreases({ positions, normals, faces, creased, vertices }: {
  readonly positions: readonly number[];
  readonly normals: number[];
  readonly faces: readonly (readonly number[])[];
  readonly creased: readonly boolean[];
  /** Only these crease vertices have moved or touch a face that has changed. */
  readonly vertices?: ReadonlySet<number>;
}): void {
  const sides = new Map<number, Vector[]>();
  const sums: Map<number, [number, number, number]> = new Map();
  if (vertices) for (const id of vertices) sums.set(id, [0, 0, 0]);
  else creased.forEach((sharp, id) => sharp && sums.set(id, [0, 0, 0]));
  for (const face of faces) {
    if (!face.some((id) => creased[id])) continue;
    const area: [number, number, number] = [0, 0, 0];
    // Relative to one corner of the face, which keeps the digits.
    const base: number = 3 * face[0]!;
    face.forEach((id, i) => {
      const next: number = face[(i + 1) % face.length]!;
      for (let a: number = 0; a < 3; ++a) {
        const [b, c]: [number, number] = [(a + 1) % 3, (a + 2) % 3];
        area[a]! += (positions[3 * id + b]! - positions[base + b]!) * (positions[3 * next + c]! - positions[base + c]!)
          - (positions[3 * id + c]! - positions[base + c]!) * (positions[3 * next + b]! - positions[base + b]!);
      }
    });
    for (const id of face) {
      const sum: [number, number, number] | undefined = sums.get(id);
      if (!sum) continue;
      const adjacent = sides.get(id);
      if (adjacent) adjacent.push(area);
      else sides.set(id, [area]);
      for (let a: number = 0; a < 3; ++a) sum[a]! += area[a]!;
    }
  }
  for (const [id, sum] of sums) {
    const adjacent = sides.get(id);
    if (!adjacent) continue;
    // Tangency gives a nondegenerate side no outward component either.
    const unsupported = adjacent.some((area) =>
      dot(area, sum) <= 0 && (area[0] !== 0 || area[1] !== 0 || area[2] !== 0));
    const direction = unsupported ? (supported(adjacent) ?? sum) : sum;
    const size = hypotBinary64(...direction);
    if (size)
      for (let a = 0; a < 3; ++a)
      normals[3 * id +
      a] = direction[a]! / size;
  }
}

function dot(a: Vector, b: Vector): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/**
 * The smallest spherical cap around a crease's normals touches two or
 * three of them. Test its possible axes only when the area mean fails.
 * A folded star with no open supporting hemisphere keeps its original mean.
 */
function supported(areas: readonly Vector[]): Vector | undefined {
  const unit: Vector[] = [];
  for (const area of areas) {
    const length = hypotBinary64(...area);
    if (length)
      unit.push([area[0] / length, area[1] / length, area[2] / length]);
  }
  const supports = (axis: Vector): boolean => unit.every(
    (n) => dot(axis, n) > 0,
  );
  for (const [i, a] of unit.entries()) {
    for (let j = 0; j < i; ++j) {
      const b = unit[j]!;
      const middle: Vector = [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
      if (supports(middle)) return middle;
      for (let k = 0; k < j; ++k) {
        const c = unit[k]!;
        const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2];
        const u = a[0] - c[0], v = a[1] - c[1], w = a[2] - c[2];
        const axis: Vector = [y * w - z * v, z * u - x * w, x * v - y * u];
        if (dot(axis, a) < 0) for (let d = 0; d < 3; ++d) axis[d]! *= -1;
        if (supports(axis)) return axis;
      }
    }
  }
  return undefined;
}
