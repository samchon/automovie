import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";
import { authoredLimit } from "../authored-measures/authoredLimit";

type Dimension = AutoMovieArchetypePetBowl.Dimension;

/** Authored positive limits of the food scoop. */
export const SCOOP_LIMITS: Readonly<
  Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>
> = {
  cupDiameter: authoredLimit(
    "m",
    "The cup's outer rim is a positive diameter.",
  ),
  cupBaseDiameter: authoredLimit(
    "m",
    "The cup's flat inner floor has a positive diameter.",
  ),
  cupDepth: authoredLimit(
    "m",
    "The cup rises from its floor to its open rim.",
  ),
  wallThickness: authoredLimit(
    "m",
    "The cup wall and floor have a positive thickness.",
  ),
  handleLength: authoredLimit("m", "The handle reaches from the cup wall."),
  handleWidth: authoredLimit("m", "The handle bar has a positive width."),
  handleThickness: authoredLimit(
    "m",
    "The handle bar has a positive thickness.",
  ),
  mass: authoredLimit("kg", "The scoop has a positive mass."),
};
