import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * Give every vertex on a crease the mean of the faces around it, by their area.
 *
 * The surface has two normals on a crease. The mean keeps shading from jumping
 * from one side to the other. It also opposes no sound face beside the crease,
 * while the normal of one side opposes the faces of the other where a rim is
 * sharper than a right angle.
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
      if (sum) for (let a: number = 0; a < 3; ++a) sum[a]! += area[a]!;
    }
  }
  for (const [id, sum] of sums) {
    const size: number = hypotBinary64(sum[0], sum[1], sum[2]);
    if (size) for (let a: number = 0; a < 3; ++a) normals[3 * id + a] = sum[a]! / size;
  }
}
