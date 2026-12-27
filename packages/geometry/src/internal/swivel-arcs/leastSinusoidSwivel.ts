import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { DEG2RAD } from "../rotation/quaternion";
import type { ISwivelSinusoid } from "./ISwivelSinusoid";

export function leastSinusoidSwivel(
  f: ISwivelSinusoid,
): number | null {
  return f.b === 0 && f.c === 0 ? null : atan2Binary64(-f.c, -f.b) / DEG2RAD;
}
