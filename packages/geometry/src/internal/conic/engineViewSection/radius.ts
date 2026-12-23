
import { radius as conicRadius } from "../engineViewConic/radius";
import type { IAutoMoviePolarSector } from "../../../geometry/curve/IAutoMoviePolarSector";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";

/**
 * Read the source radius and two angle derivatives at a periodic angle.
 *
 * Throws for a failed source or a phase without an admitted ray;
 * `AutoMovieGeometryViewConic.read` is the nullable reading.
 */
export function radius(
  section: IAutoMovieViewSection.ISection,
  phi: number,
): IAutoMoviePolarSector.Jet {
  return conicRadius(section.conics, phi);
}
