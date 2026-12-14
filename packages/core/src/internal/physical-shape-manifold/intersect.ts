import type { IFlat } from "./IFlat";
import { clip } from "./clip";

/*
 * The intersection of two hulls; empty when two crossing segments meet at one
 * point.
 */
export function intersect(a: IFlat[], b: IFlat[], band: number): IFlat[] {
  if (a.length === 1) return [a[0]!];
  if (b.length === 1) return [b[0]!];
  if (a.length >= 3) return clip(b, a);
  if (b.length >= 3) return clip(a, b);
  // Two segments: an overlap only when they are collinear.
  const da: IFlat = { x: a[1]!.x - a[0]!.x, y: a[1]!.y - a[0]!.y };
  const la: number = Math.hypot(da.x, da.y);
  const offsets: number[] = b.map(
    (p: IFlat): number =>
      Math.abs(da.x * (p.y - a[0]!.y) - da.y * (p.x - a[0]!.x)) / la,
  );
  if (offsets.some((offset: number): boolean => offset > band)) return [];
  function along(p: IFlat): number {
    return ((p.x - a[0]!.x) * da.x + (p.y - a[0]!.y) * da.y) / (la * la);
  }
  const low: number = Math.max(0, Math.min(along(b[0]!), along(b[1]!)));
  const high: number = Math.min(1, Math.max(along(b[0]!), along(b[1]!)));
  if (low > high) return [];
  function at(t: number): IFlat {
    return {
      x: a[0]!.x + da.x * t,
      y: a[0]!.y + da.y * t,
    };
  }
  return low === high ? [at(low)] : [at(low), at(high)];
}
