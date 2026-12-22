import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";
import { authoredLimit } from "../authored-measures/authoredLimit";

type Dimension = AutoMovieArchetypePetBowl.Dimension;

/** Authored positive limits of the weighted floor bowl. */
export const BOWL_LIMITS: Readonly<
  Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>
> = {
  baseDiameter: authoredLimit(
    "m",
    "The wide base is the bowl's widest round.",
  ),
  rimDiameter: authoredLimit("m", "The rim opening is a positive diameter."),
  floorDiameter: authoredLimit(
    "m",
    "The flat inner floor has a positive diameter.",
  ),
  height: authoredLimit("m", "The bowl rises from the floor to the rim."),
  wallThickness: authoredLimit("m", "The bowl wall has a positive thickness."),
  floorThickness: authoredLimit(
    "m",
    "The bowl's solid floor has a positive thickness.",
  ),
  footHeight: authoredLimit(
    "m",
    "The rubber foot ring stands the bowl off the floor.",
  ),
  mass: authoredLimit(
    "kg",
    "The bowl and its rubber foot have a positive mass.",
  ),
};
