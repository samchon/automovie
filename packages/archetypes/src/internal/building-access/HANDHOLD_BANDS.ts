import type { AutoMovieArchetypeHandhold } from "../../architecture/structure/AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { HANDHOLD_SHARED } from "./HANDHOLD_SHARED";

/** The band of each free dimension, by kind. */
export const HANDHOLD_BANDS: Readonly<
  Record<
    AutoMovieArchetypeHandhold.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeHandhold.Dimension, IAutoMovieArchetypeBand>>
    >
  >
> = {
  pole: {
    ...HANDHOLD_SHARED,
    mass: AutoMovieArchetypeBand.of(
      "kg",
      3,
      6,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  strap: HANDHOLD_SHARED,
};
