import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeSpacecraft } from "../../vehicles/air/AutoMovieArchetypeSpacecraft";
import { SPACECRAFT_CAPSULE_SOURCE } from "./SPACECRAFT_CAPSULE_SOURCE";
import { SPACECRAFT_CREW_COMPARTMENT_SOURCE } from "./SPACECRAFT_CREW_COMPARTMENT_SOURCE";
import { SPACECRAFT_PASSAGE_SOURCE } from "./SPACECRAFT_PASSAGE_SOURCE";

/**
 * Set design bounds. The references identify the visual cue each dimension
 * supports.
 */
export const SPACECRAFT_BANDS: Readonly<
  Record<AutoMovieArchetypeSpacecraft.DrawnDimension, IAutoMovieArchetypeBand>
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
    `Fictional clear opening sized for an upright performer. Analogy: ${SPACECRAFT_CAPSULE_SOURCE}`,
  ),
  hatchHeight: AutoMovieArchetypeBand.metres(
    1.95,
    2.2,
    `Fictional clearance for the boarding performer. Analogy: ${SPACECRAFT_CAPSULE_SOURCE}`,
  ),
  walkwayLength: AutoMovieArchetypeBand.metres(
    2,
    4,
    `Fictional run for a full boarding stride before the threshold. Analogy: ${SPACECRAFT_PASSAGE_SOURCE}`,
  ),
};
