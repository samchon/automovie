import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";
import { authoredLimit } from "../authored-measures/authoredLimit";

type Dimension = AutoMovieArchetypePetBowl.Dimension;

/** Authored positive limits of the food bag. */
export const FOOD_BAG_LIMITS: Readonly<
  Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>
> = {
  bagWidth: authoredLimit("m", "The bag's front carries its label."),
  bagDepth: authoredLimit("m", "The hand closes across the bag's depth."),
  bagHeight: authoredLimit("m", "The bag stands up to its open top."),
  wallThickness: authoredLimit("m", "The bag's film has a thickness."),
  fill: authoredLimit("m", "The food lies in the bag up to a level."),
  mass: authoredLimit("kg", "The bag and the food in it weigh something."),
};
