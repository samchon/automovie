import type { AutoMovieVector3Tuple } from "@automovie/interface";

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
  const sides = new Map<number, AutoMovieVector3Tuple[]>();
  const sums: Map<number, [number, number, number]> = new Map();
  if (vertices) for (const id of vertices) sums.set(id, [0, 0, 0]);
  else creased.forEach((sharp, id) => sharp && sums.set(id, [0, 0, 0]));
  for (let f: number = 0; f < faces.length; ++f) {
    const face = faces[f]!;
    let touches: boolean = false;
    for (let i: number = 0; i < face.length; ++i) {
      if (sums.has(face[i]!)) {
        touches = true;
        break;
      }
    }
    if (!touches) continue;
    let ax: number = 0;
    let ay: number = 0;
    let az: number = 0;
    // Relative to one corner of the face, which keeps the digits.
    const base: number = 3 * face[0]!;
    const bx0: number = positions[base]!;
    const by0: number = positions[base + 1]!;
    const bz0: number = positions[base + 2]!;
    const len: number = face.length;
    for (let i: number = 0; i < len; ++i) {
      const o1: number = 3 * face[i]!;
      const o2: number = 3 * face[i + 1 === len ? 0 : i + 1]!;
      const x1: number = positions[o1]! - bx0;
      const y1: number = positions[o1 + 1]! - by0;
      const z1: number = positions[o1 + 2]! - bz0;
      const x2: number = positions[o2]! - bx0;
      const y2: number = positions[o2 + 1]! - by0;
      const z2: number = positions[o2 + 2]! - bz0;
      ax += y1 * z2 - z1 * y2;
      ay += z1 * x2 - x1 * z2;
      az += x1 * y2 - y1 * x2;
    }
    const area: [number, number, number] = [ax, ay, az];
    for (let i: number = 0; i < len; ++i) {
      const id: number = face[i]!;
      const sum: [number, number, number] | undefined = sums.get(id);
      if (!sum) continue;
      const adjacent = sides.get(id);
      if (adjacent) adjacent.push(area);
      else sides.set(id, [area]);
      sum[0] += ax;
      sum[1] += ay;
      sum[2] += az;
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

function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/**
 * The smallest spherical cap around a crease's normals touches two or
 * three of them. Test its possible axes only when the area mean fails.
 * A folded star with no open supporting hemisphere keeps its original mean.
 */
function supported(areas: readonly AutoMovieVector3Tuple[]): AutoMovieVector3Tuple | undefined {
  const unit: AutoMovieVector3Tuple[] = [];
  for (const area of areas) {
    const length = hypotBinary64(...area);
    if (length)
      unit.push([area[0] / length, area[1] / length, area[2] / length]);
  }
  const supports = (axis: AutoMovieVector3Tuple): boolean => unit.every(
    (n) => dot(axis, n) > 0,
  );
  for (const [i, a] of unit.entries()) {
    for (let j = 0; j < i; ++j) {
      const b = unit[j]!;
      const middle: AutoMovieVector3Tuple = [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
      if (supports(middle)) return middle;
      for (let k = 0; k < j; ++k) {
        const c = unit[k]!;
        const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2];
        const u = a[0] - c[0], v = a[1] - c[1], w = a[2] - c[2];
        const axis: AutoMovieVector3Tuple = [y * w - z * v, z * u - x * w, x * v - y * u];
        if (dot(axis, a) < 0) for (let d = 0; d < 3; ++d) axis[d]! *= -1;
        if (supports(axis)) return axis;
      }
    }
  }
  return undefined;
}
