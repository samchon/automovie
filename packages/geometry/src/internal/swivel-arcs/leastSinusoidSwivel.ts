import type { ISwivelSinusoid } from "./ISwivelSinusoid";

import { DEG2RAD } from "../rotation/quaternion";

export function leastSinusoidSwivel(
  f: ISwivelSinusoid,
): number | null {
  return f.b === 0 && f.c === 0 ? null : Math.atan2(-f.c, -f.b) / DEG2RAD;
}
