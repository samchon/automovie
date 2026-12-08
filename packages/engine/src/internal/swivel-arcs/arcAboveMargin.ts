import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { DEG2RAD } from "../rotation/quaternion";

export function arcAboveMargin(
  f: IAutoMovieSwivelArcs.ISinusoid,
  margin: number,
): IAutoMovieSwivelArcs.IArc | "all" | null {
  const radius: number = Math.hypot(f.b, f.c);
  if (f.a - radius > margin) return "all";
  if (f.a + radius <= margin) return null;
  const centre: number =
    Math.atan2(f.c, f.b) / DEG2RAD;
  const half: number =
    Math.acos((margin - f.a) / radius) / DEG2RAD;
  return { from: centre - half, to: centre + half };
}
