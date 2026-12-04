import type { IAutoMoviePolarSector, IAutoMovieViewSection } from "@automovie/interface";
import { AutoMovieEngineViewConic } from "../../../geometry/AutoMovieEngineViewConic";

export function radius(
  section: IAutoMovieViewSection.ISection,
  phi: number,
): IAutoMoviePolarSector.Jet {
  return AutoMovieEngineViewConic.radius(section.conics, phi);
}
