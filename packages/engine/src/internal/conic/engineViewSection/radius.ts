import type {
  IAutoMoviePolarSector,
  IAutoMovieViewSection,
} from "@automovie/interface";

import { radius as conicRadius } from "../engineViewConic/radius";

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
  return conicRadius(section.conics, phi);
}
