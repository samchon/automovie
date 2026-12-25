import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeSpacecraft } from "../../models/vehicles/air/AutoMovieArchetypeSpacecraft";
import { together } from "../authored-measures/together";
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
    together(
    {
      type: "estimate",
      reason: "no such craft exists, so this is a set length for a blunt tapered silhouette",
    },
    SPACECRAFT_CAPSULE_SOURCE,
  ),
  ),
  width: AutoMovieArchetypeBand.metres(
    3.4,
    5,
    together(
    {
      type: "estimate",
      reason: "no such craft exists, so this is a cabin width for the central route beside the crew station",
    },
    SPACECRAFT_CREW_COMPARTMENT_SOURCE,
  ),
  ),
  cabinHeight: AutoMovieArchetypeBand.metres(
    2.45,
    3.25,
    together(
    {
      type: "estimate",
      reason: "no such craft exists, so this is a standing floor-to-ceiling height for cabin scenes",
    },
    SPACECRAFT_CREW_COMPARTMENT_SOURCE,
  ),
  ),
  hatchWidth: AutoMovieArchetypeBand.metres(
    1.25,
    1.6,
    together(
    {
      type: "estimate",
      reason: "no such craft exists, so this is the width of a clear opening for one upright person",
    },
    SPACECRAFT_CAPSULE_SOURCE,
  ),
  ),
  hatchHeight: AutoMovieArchetypeBand.metres(
    1.95,
    2.2,
    together(
    {
      type: "estimate",
      reason: "no such craft exists, so this is the height of a clear opening for one upright person",
    },
    SPACECRAFT_CAPSULE_SOURCE,
  ),
  ),
  walkwayLength: AutoMovieArchetypeBand.metres(
    2,
    4,
    together(
    {
      type: "estimate",
      reason: "no such craft exists, so this is the length of a walkway behind the hatch",
    },
    SPACECRAFT_PASSAGE_SOURCE,
  ),
  ),
};
