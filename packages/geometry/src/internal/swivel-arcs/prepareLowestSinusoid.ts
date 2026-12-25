import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import type { ISwivelSinusoid } from "./ISwivelSinusoid";

import { DEG2RAD } from "../rotation/quaternion";
import { leastSinusoidSwivel } from "./leastSinusoidSwivel";

export function prepareLowestSinusoid(
  f: ISwivelSinusoid,
): (low: number, high: number) => number {
  const trough: number | null = leastSinusoidSwivel(f);
  if (trough === null) return (): number => f.a;
  const bottom: number = f.a - hypotBinary64(f.b, f.c);
  function at(degrees: number): number {
    return (
      f.a +
      f.b * cosBinary64(degrees * DEG2RAD) +
      f.c * sinBinary64(degrees * DEG2RAD)
    );
  }
  return (low: number, high: number): number =>
    high - low >= 360 || trough + 360 * Math.ceil((low - trough) / 360) <= high
      ? bottom
      : Math.min(at(low), at(high));
}
