import type { IHumanLashRoot } from "./IHumanLashRoot";

/**
 * Read a lash's root and the frame of its skin triangle.
 *
 * Ported from `attach` in HumanGenProc's crates/procedural/src/brows.rs at
 * 63a1591e (MIT, Copyright (c) 2026 SamG-Coder and contributors).
 *
 * @param positions Skin positions, three per vertex, metres.
 * @param root The lash's place on the skin.
 * @param out Receives the root, the first edge's direction, the normal's cross
 *   product with it and the normal, three coordinates each.
 * @returns Whether the triangle has a normal.
 */
export function readHumanLashFrame(
  positions: ArrayLike<number>,
  root: Pick<IHumanLashRoot, "corners" | "weights">,
  out: Float64Array,
): boolean {
  const [a, b, c]: number[] = root.corners.map((corner: number): number => 3 * corner);
  const [wa, wb, wc]: IHumanLashRoot["weights"] = root.weights;
  for (let k: number = 0; k < 3; ++k)
    out[k] = wa * positions[a! + k]! + wb * positions[b! + k]! + wc * positions[c! + k]!;
  let ux: number = positions[b!]! - positions[a!]!;
  let uy: number = positions[b! + 1]! - positions[a! + 1]!;
  let uz: number = positions[b! + 2]! - positions[a! + 2]!;
  let size: number = Math.hypot(ux, uy, uz);
  if (size === 0) return false;
  ux /= size;
  uy /= size;
  uz /= size;
  const x: number = positions[c!]! - positions[a!]!;
  const y: number = positions[c! + 1]! - positions[a! + 1]!;
  const z: number = positions[c! + 2]! - positions[a! + 2]!;
  let nx: number = uy * z - uz * y;
  let ny: number = uz * x - ux * z;
  let nz: number = ux * y - uy * x;
  size = Math.hypot(nx, ny, nz);
  if (size === 0) return false;
  nx /= size;
  ny /= size;
  nz /= size;
  out[3] = ux;
  out[4] = uy;
  out[5] = uz;
  out[6] = ny * uz - nz * uy;
  out[7] = nz * ux - nx * uz;
  out[8] = nx * uy - ny * ux;
  out[9] = nx;
  out[10] = ny;
  out[11] = nz;
  return true;
}
