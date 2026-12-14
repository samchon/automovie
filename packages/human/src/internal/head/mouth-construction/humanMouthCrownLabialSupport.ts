import type { IAutoMovieHumanToothPlacement } from "@automovie/interface";

import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanToothCrownSections } from "./humanToothCrownSections";

/**
 * Held labial extremes `[x, z]` of one crown on the +Z side, mm, for bounding
 * the anterior vestibule wall's sweep past fuller visible-top crowns.
 *
 * Includes both the labial midpoint (`u = 0`) and the exact closed-form `+X`
 * conic-quarter support point on each labial quarter (Jolt
 * `ConvexHullShape::GetSupportingFace`, MIT) so rotated lateral incisors and
 * canines do not poke their mesial-labial corners past the vestibule parabola.
 */
export function humanMouthCrownLabialSupport(
  tooth: IAutoMovieHumanToothPlacement,
): [number, number][] {
  const crown: IHumanToothCrownSections = humanToothCrownSections(tooth);
  const w: number = crown.shoulder / (1 - crown.shoulder);
  const out: [number, number][] = [];
  for (const [above, half, labial] of crown.held) {
    const cx: number = tooth.neck[0] + crown.axis[0] * above;
    const cz: number = tooth.neck[2] + crown.axis[2] * above;
    out.push([cx + crown.v[0] * labial, cz + crown.v[2] * labial]);
    const b: number = crown.v[0] * labial;
    for (const su of [-1, 1] as const) {
      const a: number = su * half * crown.u[0];
      if (!(a > 0 && b > 0)) continue;
      const u: number =
        (a - b + Math.hypot(a - b, 2 * w * Math.sqrt(a * b))) / (2 * w * b);
      const d: number = u * u + 2 * w * u + 1;
      const fu: number = (u * u + 2 * w * u) / d;
      const fv: number = (2 * w * u + 1) / d;
      out.push([
        cx + su * half * fu * crown.u[0] + labial * fv * crown.v[0],
        cz + su * half * fu * crown.u[2] + labial * fv * crown.v[2],
      ]);
    }
  }
  return out;
}
