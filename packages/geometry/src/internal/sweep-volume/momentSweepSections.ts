import type { IAutoMovieSweepSection, IAutoMovieSweepSurface } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ICompiledSweepSurface } from "../mesh-sweep/ICompiledSweepSurface";
import type { ISweepSectionRow } from "../mesh-sweep/ISweepSectionRow";

/**
 * Prepare unscaled section areas and first moments.
 *
 * A sweep by direction is read as radii at even angles. In a sweep by parameter the
 * readings are points of its loops at no stated angle, so the polygon through them counts,
 * less those of its holes.
 *
 * @param steps Sections, each at the middle of its share of the sweep.
 * @param directions Readings of each loop, spread evenly.
 */
export function momentSweepSections(
  surface: IAutoMovieSweepSurface,
  steps: number,
  directions: number,
): Float64Array {
  const out: Float64Array = new Float64Array(3 * steps);
  // A caller-supplied surface can provide its profile directly.
  const compiled: IAutoMovieSweepSurface & Partial<ICompiledSweepSurface> =
    surface;
  if (surface.sweep.correspondence === "parameter") {
    for (let i: number = 0; i < steps; ++i) {
      const u: number = (i + 0.5) / steps;
      const row: ISweepSectionRow | undefined = compiled.prepareRow?.(u);
      for (let loop: number = 0; loop < surface.loops; ++loop) {
        let area: number = 0;
        let mx: number = 0;
        let my: number = 0;
        const point = (d: number): IAutoMovieSweepSection.IPoint =>
          row === undefined
            ? surface.shape(u, d / directions, loop)
            : row.shape(d / directions, loop);
        let from: IAutoMovieSweepSection.IPoint = point(directions - 1);
        for (let d: number = 0; d < directions; ++d) {
          const to: IAutoMovieSweepSection.IPoint = point(d);
          const turned: number = from.x * to.y - from.y * to.x;
          area += turned;
          mx += turned * (from.x + to.x);
          my += turned * (from.y + to.y);
          from = to;
        }
        // A loop counts the same whichever way it goes round.
        const sign: number = (area < 0 ? -1 : 1) * (loop === 0 ? 1 : -1);
        out[3 * i]! += (sign * area) / 2;
        out[3 * i + 1]! += (sign * mx) / 6;
        out[3 * i + 2]! += (sign * my) / 6;
      }
    }
    return out;
  }
  const cos: Float64Array = new Float64Array(directions);
  const sin: Float64Array = new Float64Array(directions);
  const angleStep: number = (2 * Math.PI) / directions;
  for (let d: number = 0; d < directions; ++d) {
    const angle: number = angleStep * (d + 0.5);
    cos[d] = AutoMovieGeometryMath.cos(angle);
    sin[d] = AutoMovieGeometryMath.sin(angle);
  }
  for (let i: number = 0; i < steps; ++i) {
    const u: number = (i + 0.5) / steps;
    const row: ISweepSectionRow | undefined = compiled.prepareRow?.(u);
    let area: number = 0;
    let mx: number = 0;
    let my: number = 0;
    for (let d: number = 0; d < directions; ++d) {
      const v: number = (d + 0.5) / directions;
      const r: number = row === undefined ? surface.profile(u, v) : row.profile(v);
      const r2: number = r * r;
      const r3: number = r2 * r;
      area += r2;
      mx += r3 * cos[d]!;
      my += r3 * sin[d]!;
    }
    out[3 * i] = (area * angleStep) / 2;
    out[3 * i + 1] = (mx * angleStep) / 3;
    out[3 * i + 2] = (my * angleStep) / 3;
  }
  return out;
}
