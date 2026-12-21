import type { IAutoMovieHumanTrunkAssembly } from "@automovie/interface";

import { humanSeamAdopt } from "../../seam/seam/humanSeamAdopt";
import { humanSeamKnotControls } from "../../seam/seam-knot/humanSeamKnotControls";
import { HUMAN_TRUNK_QUADRANT_ORDER } from "../trunk-quadrant/HUMAN_TRUNK_QUADRANT_ORDER";

/**
 * The ring's controls, `[x_0 .. x_255, z_0 .. z_255]`.
 *
 * Uses bilateral symmetry across `z = 0`: evaluates the left half (`0..N/2`)
 * directly and mirrors each interior knot `k` to `N - k` as `[x, -z]`.
 *
 * @param guides The left side's guides in rising knot order, midline to midline.
 * @param sectors The left side's sectors: sector j lies between guide j and guide j + 1.
 * @returns The section's coefficients in the chain's spline layout.
 */
export function humanTrunkAssemblyControls(
  guides: readonly IAutoMovieHumanTrunkAssembly.IGuide[],
  sectors: readonly IAutoMovieHumanTrunkAssembly.Sector[],
): number[] {
  const n: number = guides.length;
  if (sectors.length !== n - 1)
    throw new Error(
      `A ring of ${n} left guides needs ${n - 1} sectors, not ${sectors.length}`,
    );
  const count: number = HUMAN_TRUNK_QUADRANT_ORDER;
  const h: number = (2 * Math.PI) / count;
  const h2Over6: number = (h * h) / 6;
  const out: number[] = new Array<number>(2 * count);

  for (let j: number = 0; j < n; ++j) {
    const g: IAutoMovieHumanTrunkAssembly.IGuide = guides[j]!;
    const [p, d1, d2] = humanSeamAdopt(g.jet, g.speed, 0);
    const [before, at, after] = humanSeamKnotControls([p, d1, d2], h);
    const prev: number = (g.knot - 1 + count) % count;
    const next: number = (g.knot + 1) % count;
    out[prev] = before[0]!;
    out[count + prev] = before[1]!;
    out[g.knot] = at[0]!;
    out[count + g.knot] = at[1]!;
    out[next] = after[0]!;
    out[count + next] = after[1]!;

    if (j < n - 1) {
      const nextGuide: IAutoMovieHumanTrunkAssembly.IGuide = guides[j + 1]!;
      const spans: number = (nextGuide.knot - g.knot + count) % count || count;
      if (spans < 4)
        throw new Error(`Sector left sector ${j} has ${spans} spans; a sector needs four`);
      const sector: IAutoMovieHumanTrunkAssembly.Sector = sectors[j]!;
      for (let i: number = 2; i <= spans - 2; ++i) {
        const k: number = g.knot + i;
        const [q, , q2] = sector((2 * Math.PI * k) / count);
        out[k] = q[0]! - h2Over6 * q2[0]!;
        out[count + k] = q[1]! - h2Over6 * q2[1]!;
      }
    }
  }
  // Reflect interior left knots (1 .. N/2 - 1) to the right side (N - k).
  const half: number = count >> 1;
  for (let k: number = 1; k < half; ++k) {
    const mirrorK: number = count - k;
    out[mirrorK] = out[k]!;
    out[count + mirrorK] = -out[count + k]!;
  }
  return out;
}
