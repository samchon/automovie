import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeStageJacket.Dimension;

const width = quantity<Dimension>("width");
const frontWidth = quantity<Dimension>("frontWidth");
const panel = difference(
  quantity<Dimension>("length"),
  quantity<Dimension>("sleeveLength"),
);

/** How the panels and pockets follow the jacket; every share is an estimate. */
export const STAGE_JACKET_LAWS: Readonly<
  Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>
> = {
  frontWidth: scaled(0.42, width),
  shoulderSeam: scaled(0.4, width),
  pocketAcross: scaled(0.15, frontWidth),
  pocketWidth: scaled(0.5, frontWidth),
  pocketDrop: scaled(0.25, panel),
  pocketDepth: scaled(0.25, panel),
};
