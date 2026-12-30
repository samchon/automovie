import { insphere } from "../../binary64/insphere";

/** Test a positively oriented cell, reading its vertices only for possible hits. */
export function finiteCellContains(
  cellSphere: Float64Array,
  base: number,
  px: ArrayLike<number>,
  py: ArrayLike<number>,
  pz: ArrayLike<number>,
  c0: number, c1: number, c2: number, c3: number,
  qx: number, qy: number, qz: number,
): boolean {
  const dxq: number = qx - cellSphere[base]!;
  const dyq: number = qy - cellSphere[base + 1]!;
  const dzq: number = qz - cellSphere[base + 2]!;
  if (dxq * dxq + dyq * dyq + dzq * dzq > cellSphere[base + 3]!) return false;
  return (
    insphere(
      px[c0]!,
      py[c0]!,
      pz[c0]!,
      px[c1]!,
      py[c1]!,
      pz[c1]!,
      px[c2]!,
      py[c2]!,
      pz[c2]!,
      px[c3]!,
      py[c3]!,
      pz[c3]!,
      qx,
      qy,
      qz,
    ) < 0
  );
}
