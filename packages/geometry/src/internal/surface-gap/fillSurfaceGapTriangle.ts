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
  const length: number = Math.sqrt(x * x + y * y + z * z);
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
  for (let k: number = 0; k < 3; ++k)
    centre[k] = (vertices[k]! +
    vertices[3 +
    k]! +
    vertices[6 +
    k]!) / 3;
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
    around = Math.max(around, Math.sqrt(dx * dx + dy * dy + dz * dz));
    let ex: number = vertices[to]! -
      vertices[from]!, ey: number = vertices[to +
      1]! -
      vertices[from +
      1]!, ez: number = vertices[to +
      2]! -
      vertices[from +
      2]!;
    const long: number = Math.sqrt(ex * ex + ey * ey + ez * ez);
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
  out.tolerance = FLATNESS * around;
}

/** Coplanarity of a feature, relative to the size of its solid, as that of any other core. */
const FLATNESS: number = 1e-9;
