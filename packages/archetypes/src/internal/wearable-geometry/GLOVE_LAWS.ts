import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeGlove.Dimension;

/**
 * How large the pocket is on the palm where the author measures none; both
 * shares are estimated.
 */
export const GLOVE_LAWS: Readonly<
  Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>
> = {
  pocketWidth: scaled(1 / 2, quantity<Dimension>("width")),
  pocketLength: scaled(1 / 3, quantity<Dimension>("length")),
};
