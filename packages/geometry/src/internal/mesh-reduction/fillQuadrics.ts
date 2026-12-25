import { QUADRIC } from "./QUADRIC";

/**
 * Sum the planes of each vertex's faces, weighed by their areas, and the vertex's own
 * place. All are read from the first vertex, so that a mesh far from the origin keeps
 * its digits.
 */
export function fillQuadrics(
  positions: ArrayLike<number>,
  faces: ArrayLike<number>,
  count: number,
): Float64Array {
  const quadrics: Float64Array = new Float64Array(QUADRIC * count);
  const read = (v: number): [number, number, number] =>
    [
      positions[3 * v]! - positions[0]!,
      positions[3 * v + 1]! - positions[1]!,
      positions[3 * v + 2]! - positions[2]!,
    ];
  const add = (v: number, w: number, terms: readonly number[]): void => {
    for (let k: number = 0; k < QUADRIC; ++k)
      quadrics[QUADRIC * v +
      k]! += w * terms[k]!;
  };
  for (let i: number = 0; i < faces.length; i += 3) {
    const [ax, ay, az] = read(faces[i]!);
    const [bx, by, bz] = read(faces[i + 1]!);
    const [cx, cy, cz] = read(faces[i + 2]!);
    let x: number = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
    let y: number = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    let z: number = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const area: number = Math.sqrt(x * x + y * y + z * z);
    if (area === 0) continue;
    x /= area;
    y /= area;
    z /= area;
    const d: number = -(x * ax + y * ay + z * az);
    const plane: readonly number[] = [
      x * x,
      y * y,
      z * z,
      x * y,
      x * z,
      y * z,
      x * d,
      y * d,
      z * d,
      d * d,
      1,
    ];
    for (let corner: number = 0; corner < 3; ++corner)
      add(faces[i + corner]!, area, plane);
  }
  for (let v: number = 0; v < count; ++v) {
    const [x, y, z] = read(v);
    add(v, REGULARITY * quadrics[QUADRIC * v + 10]!, [
      1,
      1,
      1,
      0,
      0,
      0,
      -x,
      -y,
      -z,
      x * x + y * y + z * z,
      1,
    ]);
  }
  return quadrics;
}

/** Weight of a vertex's own place beside its planes, enough to rank collapses inside a flat part. */
const REGULARITY: number = 1e-7;
