import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeFingerRing } from "../../models/props/equipment/AutoMovieArchetypeFingerRing";
import { FINGER_RING_MASS_SOURCE } from "./FINGER_RING_MASS_SOURCE";
import { FINGER_RING_SIZE_SOURCE } from "./FINGER_RING_SIZE_SOURCE";
import { FINGER_RING_WIRE_SOURCE } from "./FINGER_RING_WIRE_SOURCE";

/** The band of each free dimension. */
export const FINGER_RING_BANDS: Readonly<
  Record<AutoMovieArchetypeFingerRing.Dimension, IAutoMovieModelBand>
> = {
  circumference: AutoMovieArchetypeBand.metres(
    0.049,
    0.072,
    FINGER_RING_SIZE_SOURCE,
  ),
  wire: AutoMovieArchetypeBand.metres(0.0015, 0.0025, FINGER_RING_WIRE_SOURCE),
  mass: AutoMovieArchetypeBand.of("kg", 0.002, 0.008, FINGER_RING_MASS_SOURCE),
};
