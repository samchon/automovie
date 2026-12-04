import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeBoat } from "../../../vehicles/AutoMovieArchetypeBoat";

import type { IHull } from "./IHull";

/**
 * Builds the interior and its contacts over the finished hull.
 */
export type Outfit = (
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeBoat.Affordance,
    AutoMovieArchetypeBoat.Dimension
  >,
  hull: IHull,
) => void;
