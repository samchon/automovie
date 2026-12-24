import { QUADRIC } from "./QUADRIC";

/**
 * Mean squared distance of one vertex's place from the planes that another one
 * carries (`fillQuadrics`).
 */
export function readQuadric(
  quadrics: Float64Array,
  carrier: number,
  positions: ArrayLike<number>,
  place: number,
): number {
  const at: number = QUADRIC * carrier;
  const w: number = quadrics[at + 10]!;
  if (w === 0) return 0;
  const x: number = positions[3 * place]! - positions[0]!;
  const y: number = positions[3 * place + 1]! - positions[1]!;
  const z: number = positions[3 * place + 2]! - positions[2]!;
  const rx: number = quadrics[at]! * x +
    2 * (quadrics[at +
    6]! +
    quadrics[at +
    3]! * y);
  const ry: number = quadrics[at +
    1]! * y +
    2 * (quadrics[at +
    7]! +
    quadrics[at +
    5]! * z);
  const rz: number = quadrics[at +
    2]! * z +
    2 * (quadrics[at +
    8]! +
    quadrics[at +
    4]! * x);
  return Math.abs(quadrics[at + 9]! + rx * x + ry * y + rz * z) / w;
}
