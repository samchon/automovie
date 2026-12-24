import type { ISwivelSinusoid } from "./ISwivelSinusoid";

import { DEG2RAD } from "../rotation/quaternion";
import { leastSinusoidSwivel } from "./leastSinusoidSwivel";

export function prepareLowestSinusoid(
  f: ISwivelSinusoid,
): (low: number, high: number) => number {
  const trough: number | null = leastSinusoidSwivel(f);
  if (trough === null) return (): number => f.a;
  const bottom: number = f.a - Math.hypot(f.b, f.c);
  function at(degrees: number): number {
    return (
      f.a +
      f.b * Math.cos(degrees * DEG2RAD) +
      f.c * Math.sin(degrees * DEG2RAD)
    );
  }
  return (low: number, high: number): number =>
    high - low >= 360 || trough + 360 * Math.ceil((low - trough) / 360) <= high
      ? bottom
      : Math.min(at(low), at(high));
}
