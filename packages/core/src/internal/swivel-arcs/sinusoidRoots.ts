import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { DEG2RAD } from "../rotation/quaternion";

export function sinusoidRoots(f: IAutoMovieSwivelArcs.ISinusoid): number[] {
  const radius: number = Math.hypot(f.b, f.c);
  if (radius <= 0 || Math.abs(f.a) > radius) return [];
  const centre: number =
    Math.atan2(f.c, f.b) / DEG2RAD;
  const half: number =
    Math.acos(-f.a / radius) / DEG2RAD;
  function turn(angle: number): number {
    return angle - 360 * Math.floor(angle / 360);
  }
  return half === 0 || half === 180
    ? [turn(centre + half)]
    : [turn(centre - half), turn(centre + half)];
}
