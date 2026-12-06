import type { IFlat } from "./IFlat";
import { cross } from "./cross";
import { cut } from "./cut";

/*
 * A polygon (Sutherland-Hodgman) or a segment (Cyrus-Beck) clipped by a
 * counter-clockwise convex polygon.
 */
export function clip(subject: IFlat[], window: IFlat[]): IFlat[] {
  if (subject.length === 2) {
    const s: IFlat = subject[0]!;
    const e: IFlat = subject[1]!;
    let low: number = 0;
    let high: number = 1;
    for (let i: number = 0; i < window.length; i++) {
      const p: IFlat = window[i]!;
      const q: IFlat = window[(i + 1) % window.length]!;
      const ds: number = cross(p, q, s);
      const de: number = cross(p, q, e);
      if (ds < 0 && de < 0) return [];
      if (ds < 0) low = Math.max(low, ds / (ds - de));
      else if (de < 0) high = Math.min(high, ds / (ds - de));
    }
    if (low > high) return [];
    function at(t: number): IFlat {
      return {
        x: s.x + (e.x - s.x) * t,
        y: s.y + (e.y - s.y) * t,
      };
    }
    return low === high ? [at(low)] : [at(low), at(high)];
  }
  let output: IFlat[] = subject;
  for (let i: number = 0; i < window.length && output.length; i++) {
    const p: IFlat = window[i]!;
    const q: IFlat = window[(i + 1) % window.length]!;
    const input: IFlat[] = output;
    output = [];
    for (let j: number = 0; j < input.length; j++) {
      const s: IFlat = input[j]!;
      const e: IFlat = input[(j + 1) % input.length]!;
      const ds: number = cross(p, q, s);
      const de: number = cross(p, q, e);
      if (ds >= 0) output.push(s);
      if (ds >= 0 !== de >= 0) output.push(cut(s, e, ds, de));
    }
  }
  return output;
}
