import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";
import { petBowlLimit } from "./petBowlLimit";

type Dimension = AutoMovieArchetypePetBowl.Dimension;

/** Authored positive limits of the food scoop. */
export const SCOOP_LIMITS: Readonly<
  Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>
> = {
  cupDiameter: petBowlLimit("m", "The cup's outer rim is a positive diameter."),
  cupBaseDiameter: petBowlLimit(
    "m",
    "The cup's flat inner floor has a positive diameter.",
  ),
  cupDepth: petBowlLimit("m", "The cup rises from its floor to its open rim."),
  wallThickness: petBowlLimit(
    "m",
    "The cup wall and floor have a positive thickness.",
  ),
  handleLength: petBowlLimit("m", "The handle reaches from the cup wall."),
  handleWidth: petBowlLimit("m", "The handle bar has a positive width."),
  handleThickness: petBowlLimit("m", "The handle bar has a positive thickness."),
  mass: petBowlLimit("kg", "The scoop has a positive mass."),
};
