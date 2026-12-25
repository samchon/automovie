import type { IAutoMovieConicArc } from "../../../geometry/curve/IAutoMovieConicArc";
import type { IAutoMoviePolarSector } from "../../../geometry/curve/IAutoMoviePolarSector";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";
import { radialJet } from "../engineConicArc/radialJet";
import { locate as hermiteLocate } from "../engineConicHermite/locate";
import { read } from "../engineViewConic/read";
import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";

const QUARTER: number = Math.PI / 2;
const SAMPLES_PER_QUARTER: number = 96;
const FAULT_COS: Float64Array = new Float64Array(SAMPLES_PER_QUARTER + 1);
const FAULT_SIN: Float64Array = new Float64Array(SAMPLES_PER_QUARTER + 1);
for (let k: number = 0; k <= SAMPLES_PER_QUARTER; ++k) {
  const angle: number = (k * Math.PI) / 192;
  FAULT_COS[k] = cosBinary64(angle);
  FAULT_SIN[k] = sinBinary64(angle);
}

/** Read a section's geometry fault, or `null`. */
export function geometryFault(
  section: Pick<IAutoMovieViewSection.ISection, "conics" | "box">,
): string | null {
  if (section.conics.failure !== null) return section.conics.failure;
  const e: readonly number[] = section.box.extents;
  const quarters: readonly IAutoMovieViewConic.IQuarter[] =
    section.conics.quarters;
  for (let q: number = 0; q < 4; q++) {
    const start: number = q * QUARTER;
    const alongLimit: number = e[q]! * (1 + 1e-6);
    const acrossLimit: number = e[(q + 1) % 4]! * (1 + 1e-6);
    const arc: IAutoMovieViewConic.IQuarter = quarters[q]!;
    for (let k: number = 0; k <= SAMPLES_PER_QUARTER; k++) {
      const phi: number = start + (k * Math.PI) / 192;
      let radial: IAutoMoviePolarSector.Jet | null;
      if (k === SAMPLES_PER_QUARTER) {
        // Quarter boundary phi = (q + 1) * pi/2 wraps into the next quarter in `selectPiece`;
        // match `read(section.conics, phi)` directly for exact boundary parity.
        const boundaryRay: IAutoMovieViewConic.IRay | null = read(
          section.conics,
          phi,
        );
        radial = boundaryRay === null ? null : boundaryRay.radial;
      } else {
        const local: number = phi - start;
        const toEnd: number = QUARTER - local;
        if (local === 0) {
          radial = [arc.extents[0], 0, arc.guides[0]];
        } else if (arc.start !== null && local < arc.start.angle) {
          const ray: IAutoMovieConicArc.IRay | null = hermiteLocate(
            arc.start,
            local,
          );
          radial = ray === null ? null : ray.radial;
        } else if (arc.end !== null && toEnd < arc.end.angle) {
          const ray: IAutoMovieConicArc.IRay | null = hermiteLocate(
            arc.end,
            toEnd,
          );
          radial =
            ray === null
              ? null
              : [ray.radial[0], -ray.radial[1], ray.radial[2]];
        } else {
          radial =
            radialJet(arc.extents[0], arc.extents[1], arc.shoulder, local);
        }
      }
      if (radial === null) return `no admitted source ray at angle ${phi}`;
      const r: number = radial[0];
      const first: number = radial[1];
      const second: number = radial[2];
      if (r <= 0)
        return `nonpositive radius jet ${[r, first, second]} at angle ${phi}`;
      const turn: number = r * r + 2 * first * first - r * second;
      if (turn < -1e-12 * r * r)
        return `concave or unrepresentable at angle ${phi} (curvature numerator ${turn})`;
      const along: number = r * FAULT_COS[k]!;
      const across: number = r * FAULT_SIN[k]!;
      if (along > alongLimit || across > acrossLimit)
        return `past a source support at angle ${phi}`;
    }
  }
  return null;
}
