import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeBoat } from "../../vehicles/water/AutoMovieArchetypeBoat";
import type { IBoatConstructionHull } from "./IBoatConstructionHull";

/**
 * Builds the interior and its contacts over the finished hull.
 */
export type BoatConstructionOutfit = (
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeBoat.Affordance,
    AutoMovieArchetypeBoat.Dimension
  >,
  hull: IBoatConstructionHull,
) => void;
