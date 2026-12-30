import type { IHumanSkinSketch } from "../IHumanSkinSketch";

/**
 * Find the continuous row index in `[minRow, maxRow]` along column `colF` of `sketch`
 * that comes closest to target point `(tx, ty, tz)` — used to seat branch collars
 * (shoulder/axilla, hip/groin, toe/finger webs) smoothly along the true 3D intersection curve.
 */
export function findNearestRowAlongColumn(
  sketch: IHumanSkinSketch,
  colF: number,
  tx: number,
  ty: number,
  tz: number,
  minRow: number,
  maxRow: number,
  mirrorX: boolean,
): number {
  const rows = sketch.rows;
  const r0: number = Math.max(0, Math.floor(minRow));
  const r1: number = Math.min(rows.length - 1, Math.ceil(maxRow));
  const cCount: number = rows[0]!.length;
  const cIdx: number = ((Math.round(colF) % cCount) + cCount) % cCount;
  const signX: number = mirrorX ? -1 : 1;
  let bestR: number = r0;
  let bestD2: number = Infinity;
  for (let r: number = r0; r <= r1; ++r) {
    const p = rows[r]![cIdx]!;
    const dx: number = signX * p[0] - tx;
    const dy: number = p[1] - ty;
    const dz: number = p[2] - tz;
    const d2: number = dx * dx + dy * dy + dz * dz;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestR = r;
    }
  }
  return bestR;
}
