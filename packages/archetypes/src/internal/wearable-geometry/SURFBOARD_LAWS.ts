import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypeSurfboard.Dimension;

const length = quantity<Dimension>("length");
const width = quantity<Dimension>("width");
const thickness = quantity<Dimension>("thickness");

/**
 * How a board's outline, its bend and a rider's patches follow its length,
 * width and thickness where the author measures none. Every share is an
 * estimate.
 */
export const SURFBOARD_LAWS: Readonly<
  Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>
> = {
  deckLength: scaled(0.5, length),
  deckWidth: scaled(0.8, width),
  frontWidth: scaled(0.9, width),
  rearWidth: scaled(0.93, width),
  noseWidth: scaled(0.61, width),
  tailWidth: scaled(0.76, width),
  tipWidth: scaled(0.08, width),
  tailBlock: scaled(0.3, width),
  gaugeThickness: scaled(
    0.5,
    sum(thickness, quantity<Dimension>("tipThickness")),
  ),
  tipThickness: scaled(0.35, thickness),
  noseRise: scaled(0.023, length),
  noseRocker: scaled(0.07, length),
  tailRise: scaled(0.009, length),
  tailRocker: scaled(0.031, length),
  railRound: scaled(0.3, thickness),
  gaugeRound: scaled(0.3, quantity<Dimension>("gaugeThickness")),
  tipRound: scaled(0.3, quantity<Dimension>("tipThickness")),
  palmLength: scaled(0.15, length),
  palmWidth: scaled(0.18, width),
  trunkLength: scaled(0.3, length),
};
