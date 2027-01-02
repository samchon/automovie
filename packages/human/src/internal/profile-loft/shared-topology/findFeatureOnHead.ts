import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHeadWindow } from "./IHeadWindow";

/** Find the extent of a feature on its own half of the head, or `undefined` where none lies inside. */
export function findFeatureOnHead(
  headSketch: IHumanSkinSketch,
  feature: IHumanSkinSketch,
  padMm: number = 1.5,
  right: boolean = false,
  firstRow: number = 0,
): IHeadWindow | undefined {
  let x0: number = Infinity;
  let x1: number = -Infinity;
  let y0: number = Infinity;
  let y1: number = -Infinity;
  let z0: number = Infinity;
  let z1: number = -Infinity;
  for (let r: number = firstRow; r < feature.rows.length; ++r) {
    const row = feature.rows[r]!;
    for (let c: number = 0; c < row.length; ++c) {
      const p = row[c]!;
      if (p[0] < x0) x0 = p[0];
      if (p[0] > x1) x1 = p[0];
      if (p[1] < y0) y0 = p[1];
      if (p[1] > y1) y1 = p[1];
      if (p[2] < z0) z0 = p[2];
      if (p[2] > z1) z1 = p[2];
    }
  }
  const hR: number = headSketch.rows.length;
  const hC: number = headSketch.rows[0]!.length;
  const halfC: number = Math.floor(hC / 2);
  let rMin: number = hR;
  let rMax: number = -1;
  let cMin: number = halfC;
  let cMax: number = -1;
  for (let r: number = 0; r < hR; ++r) {
    const row = headSketch.rows[r]!;
    for (let c: number = 0; c <= halfC; ++c) {
      const p = row[right ? (hC - c) % hC : c]!;
      const x: number = right ? -p[0] : p[0];
      if (
        x >= x0 - padMm &&
        x <= x1 + padMm &&
        p[1] >= y0 - padMm &&
        p[1] <= y1 + padMm &&
        p[2] >= z0 - padMm &&
        p[2] <= z1 + padMm
      ) {
        if (r < rMin) rMin = r;
        if (r > rMax) rMax = r;
        if (c < cMin) cMin = c;
        if (c > cMax) cMax = c;
      }
    }
  }
  if (rMax < rMin) return undefined;
  return { rMin, rMax, cMin, cMax };
}
