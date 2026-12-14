import type { IFlat } from "./IFlat";

/*
 * Where an edge crosses the clip line.
 */
export function cut(s: IFlat, e: IFlat, ds: number, de: number): IFlat {
  const t: number = ds / (ds - de);
  return { x: s.x + (e.x - s.x) * t, y: s.y + (e.y - s.y) * t };
}
