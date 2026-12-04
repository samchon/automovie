import type { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";

import type { Affordance } from "./Affordance";

/**
 * Emission of already admitted, fixed-size additions into the selected
 * builder.
 */
export type Addition = (
  builder: AutoMovieArchetypeBuilder<
    Affordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  >,
) => void;
