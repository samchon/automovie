import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { SEPARATION_SHARE } from "../shape-separation/SEPARATION_SHARE";
import type { ISurfaceGapTriangle } from "./ISurfaceGapTriangle";

/**
 * Write one triangle into the record of a convex solid.
 *
 * @param corners Nine numbers from `at` on.
 * @param floor Height of the corners that go down to `deep`, or `null` for none.
 */
export function fillSurfaceGapTriangle(
  out: ISurfaceGapTriangle,
  corners: Float64Array,
  at: number,
  floor: number | null,
  deep: number,
): void {
  const { vertices, faces, edges, centre, axis } = out;
  for (let k: number = 0; k < 9; ++k)
    vertices[k] =
      k % 3 === 1 && corners[at + k] === floor ? deep : corners[at + k]!;
  const ax: number = vertices[0]!, ay: number = vertices[1]!, az: number = vertices[2]!;
  const bx: number = vertices[3]! -
    ax, by: number = vertices[4]! -
    ay, bz: number = vertices[5]! -
    az;
  const cx: number = vertices[6]! -
    ax, cy: number = vertices[7]! -
    ay, cz: number = vertices[8]! -
    az;
  let x: number = by * cz -
    bz * cy, y: number = bz * cx -
    bx * cz, z: number = bx * cy -
    by * cx;
  let length = hypotBinary64(x, y, z);
  if (!(length >= MINIMUM_NORMAL_BINARY64 && length < Infinity)) {
    // A nonzero area may not fit in binary64. Form the cross product on
    // the source grid and divide out its largest component before rounding.
    const grid = finiteBinary64Grid(Array.from(vertices));
    const u = grid[3]! - grid[0]!, v = grid[4]! - grid[1]!, w = grid[5]! - grid[2]!;
    const p = grid[6]! - grid[0]!, q = grid[7]! - grid[1]!, r = grid[8]! - grid[2]!;
    const normal = [v * r - w * q, w * p - u * r, u * q - v * p];
    const magnitude = normal.map((n) => n < 0n ? -n : n);
    const largest = magnitude.reduce((a, b) => a > b ? a : b);
    const component = (i: number): number => (normal[i]! < 0n ? -1 : 1) * roundDyadicQuotient(
      { significand: magnitude[i]!, exponent: 0 }, { significand: largest, exponent: 0 },
    );
    x = component(0);
    y = component(1);
    z = component(2);
    length = hypotBinary64(x, y, z);
  }
  x /= length;
  y /= length;
  z /= length;
  let front: number = -Infinity, back: number = -Infinity;
  for (let o: number = 0; o < 9; o += 3) {
    const along: number = x * vertices[o]! +
      y * vertices[o +
      1]! +
      z * vertices[o +
      2]!;
    front = Math.max(front, along);
    back = Math.max(back, -along);
  }
  faces[0] = x;
  faces[1] = y;
  faces[2] = z;
  faces[3] = front;
  faces[4] = -x;
  faces[5] = -y;
  faces[6] = -z;
  faces[7] = back;
  for (let k: number = 0; k < 3; ++k) {
    const a = vertices[k]!, b = vertices[3 + k]!, c = vertices[6 + k]!;
    const sum = a + b + c;
    // The mean is finite even if the sum overflows. Scale by a power
    // of two so equal extreme coordinates retain every bit.
    centre[k] = Math.abs(sum) <= Number.MAX_VALUE
      ? sum / 3
      : ((a / 4 + b / 4 + c / 4) / 3) * 4;
  }
  let around: number = 0;
  for (let corner: number = 0; corner < 3; ++corner) {
    const from: number = 3 *
      corner, to: number = 3 *
      ((corner +
      1) %
      3), edge: number = 15 *
      corner;
    const dx: number = vertices[from]! -
      centre[0]!, dy: number = vertices[from +
      1]! -
      centre[1]!, dz: number = vertices[from +
      2]! -
      centre[2]!;
    around = Math.max(around, hypotBinary64(dx, dy, dz));
    let ex: number = vertices[to]! -
      vertices[from]!, ey: number = vertices[to +
      1]! -
      vertices[from +
      1]!, ez: number = vertices[to +
      2]! -
      vertices[from +
      2]!;
    const long: number = hypotBinary64(ex, ey, ez);
    ex /= long;
    ey /= long;
    ez /= long;
    for (let k: number = 0; k < 3; ++k) {
      edges[edge + k] = vertices[from + k]!;
      edges[edge + 6 + k] = faces[k]!;
      edges[edge + 9 + k] = faces[4 + k]!;
    }
    edges[edge + 3] = ex;
    edges[edge + 4] = ey;
    edges[edge + 5] = ez;
    // Between the normals of both sides lies the direction out of the triangle over this edge.
    edges[edge + 12] = ey * z - ez * y;
    edges[edge + 13] = ez * x - ex * z;
    edges[edge + 14] = ex * y - ey * x;
  }
  for (let k: number = 0; k < 3; ++k) {
    axis[k] = centre[k]!;
    axis[3 + k] = centre[k]!;
  }
  out.reach = around;
  out.girth = around;
  out.tolerance = SEPARATION_SHARE * around;
}
