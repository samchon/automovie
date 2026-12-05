import type { IAutoMoviePolarSector, IAutoMovieViewSection } from "@automovie/interface";
import { AutoMovieEngineViewConic } from "../../../geometry/AutoMovieEngineViewConic";

/**
 * Read the source radius and two angle derivatives at a periodic angle.
 *
 * Throws for a failed source or a phase without an admitted ray;
 * `AutoMovieEngineViewConic.read` is the nullable reading.
 */
export function radius(
  section: IAutoMovieViewSection.ISection,
  phi: number,
): IAutoMoviePolarSector.Jet {
  return AutoMovieEngineViewConic.radius(section.conics, phi);
}
