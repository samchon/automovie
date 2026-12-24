import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeSpacecraft } from "../../models/vehicles/air/AutoMovieArchetypeSpacecraft";
import { SPACECRAFT_CAPSULE_SOURCE } from "./SPACECRAFT_CAPSULE_SOURCE";
import { SPACECRAFT_CREW_COMPARTMENT_SOURCE } from "./SPACECRAFT_CREW_COMPARTMENT_SOURCE";
import { SPACECRAFT_PASSAGE_SOURCE } from "./SPACECRAFT_PASSAGE_SOURCE";

/**
 * Set design bounds. The references identify the visual cue each dimension
 * supports.
 */
export const SPACECRAFT_BANDS: Readonly<
  Record<AutoMovieArchetypeSpacecraft.DrawnDimension, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    6,
    9,
    `Fictional set length for a blunt tapered silhouette. Analogy: ${SPACECRAFT_CAPSULE_SOURCE}`,
  ),
  width: AutoMovieArchetypeBand.metres(
    3.4,
    5,
    `Fictional cabin width for the central route beside the crew station. Analogy: ${SPACECRAFT_CREW_COMPARTMENT_SOURCE}`,
  ),
  cabinHeight: AutoMovieArchetypeBand.metres(
    2.45,
    3.25,
    `Fictional standing floor-to-ceiling height for cabin scenes. Analogy: ${SPACECRAFT_CREW_COMPARTMENT_SOURCE}`,
  ),
  hatchWidth: AutoMovieArchetypeBand.metres(
    1.25,
    1.6,
    `Fictional width of a clear opening for one upright person. Analogy: ${SPACECRAFT_CAPSULE_SOURCE}`,
  ),
  hatchHeight: AutoMovieArchetypeBand.metres(
    1.95,
    2.2,
    `Fictional height of a clear opening for one upright person. Analogy: ${SPACECRAFT_CAPSULE_SOURCE}`,
  ),
  walkwayLength: AutoMovieArchetypeBand.metres(
    2,
    4,
    `Fictional length of a walkway behind the hatch. Analogy: ${SPACECRAFT_PASSAGE_SOURCE}`,
  ),
};
