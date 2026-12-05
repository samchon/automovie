import type { IAutoMoviePolarSector, IAutoMovieViewConic, IAutoMovieViewSection } from "@automovie/interface";
import { AutoMovieEngineViewConic } from "../../../geometry/AutoMovieEngineViewConic";

/** Read a section's geometry fault, or `null`. */
export function geometryFault(
  section: Pick<IAutoMovieViewSection.ISection, "conics" | "box">,
): string | null {
  if (section.conics.failure !== null) return section.conics.failure;
  const e: readonly number[] = section.box.extents;
  for (let q: number = 0; q < 4; q++)
    for (let k: number = 0; k <= 96; k++) {
      const start: number = (q * Math.PI) / 2;
      const phi: number = start + (k * Math.PI) / 192;
      // A diagnostic reads the nullable ray rather than the total reader.
      const ray: IAutoMovieViewConic.IRay | null =
        AutoMovieEngineViewConic.read(section.conics, phi);
      if (ray === null) return `no admitted source ray at angle ${phi}`;
      const [r, first, second]: IAutoMoviePolarSector.Jet = ray.radial;
      if (r <= 0)
        return `nonpositive radius jet ${[r, first, second]} at angle ${phi}`;
      const turn: number = r * r + 2 * first * first - r * second;
      if (turn < -1e-12 * r * r)
        return `concave or unrepresentable at angle ${phi} (curvature numerator ${turn})`;
      const along: number = r * Math.cos(phi - start);
      const across: number = r * Math.sin(phi - start);
      if (along > e[q]! * (1 + 1e-6) || across > e[(q + 1) % 4]! * (1 + 1e-6))
        return `past a source support at angle ${phi}`;
    }
  return null;
}
