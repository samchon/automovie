import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWallClock } from "../../models/props/household/AutoMovieArchetypeWallClock";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeWallClock.Dimension;

const diameter = quantity<Dimension>("diameter");

/**
 * The estimated law of each lesser size whose author states none: the dial by
 * the case's depth, marks and hands by its diameter and the gap by a hand's
 * thickness.
 */
export const WALL_CLOCK_LAWS: Readonly<
  Record<
    AutoMovieArchetypeWallClock.Lesser,
    IAutoMovieModelDeclaration.IArithmetic<Dimension>
  >
> = {
  dialHeight: scaled(0.6, quantity<Dimension>("depth")),
  markLength: scaled(0.06, diameter),
  markWidth: scaled(0.015, diameter),
  hourWidth: scaled(0.03, diameter),
  minuteWidth: scaled(0.02, diameter),
  secondWidth: scaled(0.006, diameter),
  arborDiameter: scaled(0.04, diameter),
  handGap: scaled(1, quantity<Dimension>("handThickness")),
};
