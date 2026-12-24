import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageFittedCarrier } from "../../models/props/equipment/AutoMovieArchetypeStageFittedCarrier";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { STAGE_LONGSWORD_SHARES } from "./STAGE_LONGSWORD_SHARES";

type Dimension = AutoMovieArchetypeStageFittedCarrier.Dimension;

const dim = quantity<Dimension>;
const sword = (share: keyof typeof STAGE_LONGSWORD_SHARES) =>
  scaled(STAGE_LONGSWORD_SHARES[share], dim("display"));

/** The sword's own sizes by its length, and the channel that clears them. */
export const STAGE_FITTED_CARRIER_LAWS: Readonly<
  Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>
> = {
  gripLength: sword("gripLength"),
  guardThickness: sword("guardThickness"),
  bladeWidth: sword("bladeWidth"),
  bladeThickness: sword("bladeThickness"),
  length: sum(
    dim("wall"),
    difference(
      dim("display"),
      sum(dim("gripLength"), dim("guardThickness")),
    ),
  ),
  opening: sum(dim("bladeWidth"), scaled(2, dim("gap"))),
  openingDepth: sum(dim("bladeThickness"), scaled(2, dim("gap"))),
};
