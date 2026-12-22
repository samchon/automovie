import type { IHumanScalpSurface } from "../hair-surface/IHumanScalpSurface";
import type { IHumanScalpSite } from "./IHumanScalpSite";

/**
 * Visit reproducible root sites inside the hairline, inner strata first.
 *
 * Stratify by solid angle. The integral of sin(polar) between the pole
 * and the local boundary b is 1-cos(b). Midpoint quadrature supplies
 * the azimuth marginal. Invert the conditional polar integral exactly.
 * This gives equal area on a sphere, not on an arbitrary generated head.
 * A golden-angle sequence separates neighbouring radial strata.
 *
 * @param surface Skin to sample.
 * @param count Number of sites.
 * @param sectors Cells of the azimuth quadrature.
 * @param boundary Hairline polar extent from the superior pole for each
 *   azimuth, radians.
 * @param visit Called once per site, in order. A site under an ear is left out.
 */
export function visitHumanScalpSites(
  surface: IHumanScalpSurface,
  count: number,
  sectors: number,
  boundary: (azimuth: number) => number,
  visit: (site: IHumanScalpSite, index: number) => void,
): void {
  function extent(a: number): number {
    const b: number = boundary(a);
    if (b <= 0 || b >= Math.PI)
      throw new RangeError("Expected a finite scalp boundary within the poles.");
    return b;
  }
  const step: number = 2 * Math.PI / sectors;
  const cumulative: Float64Array = new Float64Array(sectors + 1);
  for (let j: number = 0; j < sectors; ++j) {
    const half: number = Math.sin(extent((j + 0.5) * step) / 2);
    cumulative[j + 1] = cumulative[j]! + half * half;
    if (cumulative[j + 1]! <= cumulative[j]!)
      throw new RangeError("Unresolvable scalp solid angle.");
  }
  const golden: number = (Math.sqrt(5) - 1) / 2;
  for (let i: number = 0; i < count; ++i) {
    const u: number = ((i * golden) % 1) * cumulative[sectors]!;
    let lo: number = 0;
    let hi: number = sectors;
    while (hi - lo > 1) {
      const mid: number = (lo + hi) >>> 1;
      if (cumulative[mid]! > u) hi = mid;
      else lo = mid;
    }
    const azimuth: number = step *
      (lo +
      (u -
      cumulative[lo]!) / (cumulative[hi]! -
      cumulative[lo]!));
    const limit: number = extent(azimuth);
    const polar: number = 2 *
      Math.asin(Math.sqrt((i + 0.5) / count) * Math.sin(limit / 2));
    const radius: number = polar / limit;
    const sample: ReturnType<IHumanScalpSurface["sample"]> = surface.sample(azimuth, 1 - radius);
    if (sample !== null) visit({ azimuth, polar, radius, sample }, i);
  }
}
