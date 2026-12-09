import type { AutoMovieArchetypeInsect } from "../../animals/AutoMovieArchetypeInsect";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/**
 * The worker honey bee's (Apis mellifera) body length, and its fresh mass,
 * which no source read gives.
 */
export const INSECT_BANDS: Readonly<
  Record<AutoMovieArchetypeInsect.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    0.01,
    0.015,
    "Animal Diversity Web, Apis mellifera: sterile workers are smaller (adults 10-15 mm long) (https://animaldiversity.org/accounts/Apis_mellifera/)",
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.00008,
    0.00012,
    "a worker honey bee's typical fresh mass, about 0.1 g, not read at a source",
    true,
  ),
};
