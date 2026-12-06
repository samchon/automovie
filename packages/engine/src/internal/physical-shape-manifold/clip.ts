import type { IFlat } from "./IFlat";

/*
 * A polygon (Sutherland-Hodgman) or a segment (Cyrus-Beck) clipped by a
 * counter-clockwise convex polygon.
 */
export function clip(subject: IFlat[], window: IFlat[]): IFlat[] {
  const winLen: number = window.length;
  if (subject.length === 2) {
    const s: IFlat = subject[0]!;
    const e: IFlat = subject[1]!;
    const sx: number = s.x;
    const sy: number = s.y;
    const ex: number = e.x;
    const ey: number = e.y;
    let low: number = 0;
    let high: number = 1;
    for (let i: number = 0; i < winLen; i++) {
      const p: IFlat = window[i]!;
      const q: IFlat = window[i + 1 < winLen ? i + 1 : 0]!;
      const dx: number = q.x - p.x;
      const dy: number = q.y - p.y;
      const ds: number = dx * (sy - p.y) - dy * (sx - p.x);
      const de: number = dx * (ey - p.y) - dy * (ex - p.x);
      if (ds < 0 && de < 0) return [];
      if (ds < 0) low = Math.max(low, ds / (ds - de));
      else if (de < 0) high = Math.min(high, ds / (ds - de));
    }
    if (low > high) return [];
    const segDx: number = ex - sx;
    const segDy: number = ey - sy;
    const pLow: IFlat = { x: sx + segDx * low, y: sy + segDy * low };
    return low === high
      ? [pLow]
      : [pLow, { x: sx + segDx * high, y: sy + segDy * high }];
  }
  let output: IFlat[] = subject;
  for (let i: number = 0; i < winLen && output.length; i++) {
    const p: IFlat = window[i]!;
    const q: IFlat = window[i + 1 < winLen ? i + 1 : 0]!;
    const dx: number = q.x - p.x;
    const dy: number = q.y - p.y;
    const px: number = p.x;
    const py: number = p.y;
    const input: IFlat[] = output;
    const inLen: number = input.length;
    output = [];
    for (let j: number = 0; j < inLen; j++) {
      const s: IFlat = input[j]!;
      const e: IFlat = input[j + 1 < inLen ? j + 1 : 0]!;
      const ds: number = dx * (s.y - py) - dy * (s.x - px);
      const de: number = dx * (e.y - py) - dy * (e.x - px);
      const inS: boolean = ds >= 0;
      const inE: boolean = de >= 0;
      if (inS) output.push(s);
      if (inS !== inE) {
        const t: number = ds / (ds - de);
        output.push({ x: s.x + (e.x - s.x) * t, y: s.y + (e.y - s.y) * t });
      }
    }
  }
  return output;
}
