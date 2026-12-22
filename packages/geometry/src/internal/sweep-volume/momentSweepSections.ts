import type { IAutoMovieSweepSurface } from "@automovie/interface";

import type { ICompiledSweepSurface } from "../mesh-sweep/ICompiledSweepSurface";
import type { ISweepSectionRow } from "../mesh-sweep/ISweepSectionRow";
import { SWEEP_VOLUME_DIRECTIONS } from "./SWEEP_VOLUME_DIRECTIONS";
import { SWEEP_VOLUME_STEPS } from "./SWEEP_VOLUME_STEPS";

/** Prepare unscaled section areas and first moments. */
export function momentSweepSections(
  surface: IAutoMovieSweepSurface,
): Float64Array {
  const out: Float64Array = new Float64Array(3 * SWEEP_VOLUME_STEPS);
  // A caller-supplied surface can provide its profile directly.
  const compiled: IAutoMovieSweepSurface & Partial<ICompiledSweepSurface> =
    surface;
  const cos: Float64Array = new Float64Array(SWEEP_VOLUME_DIRECTIONS);
  const sin: Float64Array = new Float64Array(SWEEP_VOLUME_DIRECTIONS);
  const angleStep: number = (2 * Math.PI) / SWEEP_VOLUME_DIRECTIONS;
  const invDirections: number = 1 / SWEEP_VOLUME_DIRECTIONS;
  const areaFactor: number = Math.PI * invDirections;
  const momentFactor: number = (2 * Math.PI) / (3 * SWEEP_VOLUME_DIRECTIONS);
  for (let d: number = 0; d < SWEEP_VOLUME_DIRECTIONS; ++d) {
    const angle: number = angleStep * (d + 0.5);
    cos[d] = Math.cos(angle);
    sin[d] = Math.sin(angle);
  }
  for (let i: number = 0; i < SWEEP_VOLUME_STEPS; ++i) {
    const u: number = (i + 0.5) / SWEEP_VOLUME_STEPS;
    const row: ISweepSectionRow | undefined = compiled.prepareRow?.(u);
    let area: number = 0;
    let mx: number = 0;
    let my: number = 0;
    if (row === undefined) {
      for (let d: number = 0; d < SWEEP_VOLUME_DIRECTIONS; ++d) {
        const r: number = surface.profile(u, (d + 0.5) * invDirections);
        const r2: number = r * r;
        const r3: number = r2 * r;
        area += r2;
        mx += r3 * cos[d]!;
        my += r3 * sin[d]!;
      }
    } else {
      const readProfile: (v: number) => number = row.profile;
      for (let d: number = 0; d < SWEEP_VOLUME_DIRECTIONS; ++d) {
        const r: number = readProfile((d + 0.5) * invDirections);
        const r2: number = r * r;
        const r3: number = r2 * r;
        area += r2;
        mx += r3 * cos[d]!;
        my += r3 * sin[d]!;
      }
    }
    const base: number = 3 * i;
    out[base] = area * areaFactor;
    out[base + 1] = mx * momentFactor;
    out[base + 2] = my * momentFactor;
  }
  return out;
}
