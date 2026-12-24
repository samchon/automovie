
import { guide } from "../engineConicArc/guide";
import { read } from "./read";
import type { IAutoMoviePolarSector } from "../../../geometry/curve/IAutoMoviePolarSector";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";

/**
 * Sample native conic-turn and G2-end boundary observations.
 *
 * The samples define no interpolant. A failed curve has none, and an angle
 * without an admitted ray is omitted.
 */
export function samples(
  curve: IAutoMovieViewConic.ICurve,
): IAutoMoviePolarSector.IGuide[] {
  if (curve.failure !== null) return [];
  const result: IAutoMoviePolarSector.IGuide[] = [];
  for (let q: number = 0; q < 4; q++) {
    const arc: IAutoMovieViewConic.IQuarter = curve.quarters[q]!;
    const start: number = (q * Math.PI) / 2;
    const angles: number[] = [
      0,
      ...(arc.start === null ? [] : [arc.start.angle]),
      ...(arc.end === null ? [] : [Math.PI / 2 - arc.end.angle]),
    ];
    for (const parameter of arc.parameters.slice(1, -1))
      angles.push(
        guide(
          arc.extents[0],
          arc.extents[1],
          arc.shoulder,
          parameter,
        ).angle,
      );
    for (const angle of [...new Set(angles)].sort(
      (a: number, b: number): number => a - b,
    )) {
      const phi: number = start + angle;
      if (phi >= 2 * Math.PI || result.at(-1)?.angle === phi) continue;
      // Observations are published for every section; an unread angle
      // contributes no sample rather than a refusal.
      const ray: IAutoMovieViewConic.IRay | null = read(curve, phi);
      if (ray === null) continue;
      const jet: IAutoMoviePolarSector.Jet = ray.radial;
      result.push({
        angle: phi,
        value: jet[0],
        slope: jet[1],
        curvature: jet[2],
      });
    }
  }
  return result;
}
