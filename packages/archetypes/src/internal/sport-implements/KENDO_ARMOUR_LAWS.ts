import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKendoArmour } from "../../models/sport/equipment/AutoMovieArchetypeKendoArmour";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeKendoArmour.Dimension;

const width = quantity<Dimension>("width");
const height = quantity<Dimension>("height");
const depth = quantity<Dimension>("depth");

/**
 * How a piece's lesser sizes follow its three outer ones where the author gives
 * none, by kind. Every share is authored: no source read measures a piece's
 * parts.
 */
export const KENDO_ARMOUR_LAWS: Readonly<
  Record<
    AutoMovieArchetypeKendoArmour.Kind,
    Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>
    >
  >
> = {
  men: {
    crownHeight: scaled(0.4, height),
    grilleHeight: scaled(0.4, height),
    grilleBulge: scaled(0.15, depth),
    throatWidth: scaled(0.4, width),
    shoulderLength: scaled(2 / 3, height),
    shoulderDepth: scaled(0.4, depth),
  },
  do: {
    plateHeight: scaled(0.62, height),
    wrap: scaled(0.45, width),
  },
  kote: {
    cuffLength: scaled(0.5, height),
    cuffDiameter: scaled(1.1, depth),
    wearReach: scaled(1 / 6, height),
    strikeReach: scaled(0.15, height),
    thumbDiameter: scaled(0.55, depth),
    thumbLength: scaled(0.25, height),
  },
  tare: {
    beltHeight: scaled(0.2, height),
    flapWidth: scaled(0.3, width),
    rearFlapWidth: scaled(0.25, width),
    rearFlapHeight: scaled(0.8, height),
  },
};
