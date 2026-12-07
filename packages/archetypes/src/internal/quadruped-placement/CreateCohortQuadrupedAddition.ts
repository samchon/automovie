import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import type { CreateCohortQuadrupedAffordance } from "./CreateCohortQuadrupedAffordance";

/**
 * Emission of already admitted, fixed-size additions into the selected
 * builder.
 */
export type CreateCohortQuadrupedAddition = (
  builder: AutoMovieArchetypeBuilder<
    CreateCohortQuadrupedAffordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  >,
) => void;
