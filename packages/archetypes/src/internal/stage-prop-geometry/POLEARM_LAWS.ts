import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypePolearm.Dimension;

/**
 * How a head's shape follows its length and width where the author measures
 * none; every share is an estimate.
 */
export const POLEARM_LAWS: Readonly<
  Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>
> = {
  headThickness: scaled(0.25, quantity<Dimension>("headWidth")),
  socketLength: scaled(0.3, quantity<Dimension>("headLength")),
  neckWidth: scaled(0.4, quantity<Dimension>("headWidth")),
  bladeWidest: scaled(0.45, quantity<Dimension>("headLength")),
};
