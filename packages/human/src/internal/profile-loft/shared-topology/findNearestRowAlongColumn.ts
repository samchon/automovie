import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { sampleSketchInto } from "./sampleSketchInto";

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
  const r0: number = Math.max(0, minRow);
  const r1: number = Math.min(sketch.rows.length - 1, maxRow);
  // At a fixed fractional bearing the loft guide is a polyline. Clip
  // each segment to the anatomical interval before projecting onto it.
  const point: Float64Array = new Float64Array(3);
  sampleSketchInto(sketch, r0, colF, mirrorX, point, 0);
  let x: number = point[0]! - tx;
  let y: number = point[1]! - ty;
  let z: number = point[2]! - tz;
  let bestR: number = r0;
  let bestD2: number = x * x + y * y + z * z;
  for (let r: number = r0; r < r1;) {
    const end: number = Math.min(r1, Math.floor(r) + 1);
    sampleSketchInto(sketch, end, colF, mirrorX, point, 0);
    const a: number = point[0]! - tx;
    const b: number = point[1]! - ty;
    const c: number = point[2]! - tz;
    const dx: number = a - x, dy: number = b - y, dz: number = c - z;
    const length2: number = dx * dx + dy * dy + dz * dz;
    const t: number = length2 === 0 ? 0 : Math.max(0, Math.min(1, -(x * dx + y * dy + z * dz) / length2));
    const u: number = x + t * dx, v: number = y + t * dy, w: number = z + t * dz;
    const d2: number = u * u + v * v + w * w;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestR = r + t * (end - r);
    }
    x = a;
    y = b;
    z = c;
    r = end;
  }
  return bestR;
}
