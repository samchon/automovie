import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";
import { petBowlLimit } from "./petBowlLimit";

type Dimension = AutoMovieArchetypePetBowl.Dimension;

/** Authored positive limits of the weighted floor bowl. */
export const BOWL_LIMITS: Readonly<
  Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>
> = {
  baseDiameter: petBowlLimit("m", "The wide base is the bowl's widest round."),
  rimDiameter: petBowlLimit("m", "The rim opening is a positive diameter."),
  floorDiameter: petBowlLimit(
    "m",
    "The flat inner floor has a positive diameter.",
  ),
  height: petBowlLimit("m", "The bowl rises from the floor to the rim."),
  wallThickness: petBowlLimit("m", "The bowl wall has a positive thickness."),
  floorThickness: petBowlLimit(
    "m",
    "The bowl's solid floor has a positive thickness.",
  ),
  footHeight: petBowlLimit(
    "m",
    "The rubber foot ring stands the bowl off the floor.",
  ),
  mass: petBowlLimit("kg", "The bowl and its rubber foot have a positive mass."),
};
