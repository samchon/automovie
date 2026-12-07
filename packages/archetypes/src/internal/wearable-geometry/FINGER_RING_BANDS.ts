import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeFingerRing } from "../../props/AutoMovieArchetypeFingerRing";
import { FINGER_RING_MASS_SOURCE } from "./FINGER_RING_MASS_SOURCE";
import { FINGER_RING_SIZE_SOURCE } from "./FINGER_RING_SIZE_SOURCE";
import { FINGER_RING_WIRE_SOURCE } from "./FINGER_RING_WIRE_SOURCE";

/** The band of each free dimension. */
export const FINGER_RING_BANDS: Readonly<
  Record<AutoMovieArchetypeFingerRing.Dimension, IAutoMovieArchetypeBand>
> = {
  circumference: AutoMovieArchetypeBand.metres(
    0.049,
    0.072,
    FINGER_RING_SIZE_SOURCE,
  ),
  wire: AutoMovieArchetypeBand.metres(
    0.0015,
    0.0025,
    FINGER_RING_WIRE_SOURCE,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.002,
    0.008,
    FINGER_RING_MASS_SOURCE,
  ),
};
