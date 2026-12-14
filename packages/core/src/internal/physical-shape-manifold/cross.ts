import type { IFlat } from "./IFlat";

/*
 * Twice the signed area of the triangle `p q r`; positive when `r` lies left of
 * `p -> q`.
 */
export function cross(p: IFlat, q: IFlat, r: IFlat): number {
  return (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
}
