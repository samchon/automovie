import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeShield.Dimension;
type Laws = Readonly<
  Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>
>;

const bossRadius = quantity<Dimension>("bossRadius");
const diameter = quantity<Dimension>("diameter");

/** A boss is half a ball. */
const ROUND: Laws = { bossHeight: scaled(1, bossRadius) };

/** The hand goes through the board into the boss, whose edge sits round the hole. */
const CENTRE: Laws = {
  ...ROUND,
  holeRadius: difference(
    bossRadius,
    scaled(2, quantity<Dimension>("bossWall")),
  ),
  gripLength: scaled(2.4, bossRadius),
};

/** How a shield's sizes follow one another, by its hold; every share is an estimate. */
export const SHIELD_LAWS: Readonly<
  Record<AutoMovieArchetypeShield.IForm["hold"], Laws>
> = {
  centre: CENTRE,
  strapped: {
    ...ROUND,
    gripOffset: scaled(0.225, diameter),
    strapOffset: scaled(0.19, diameter),
    strapSpan: scaled(0.19, diameter),
  },
};
