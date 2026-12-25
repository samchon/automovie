import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFoldingKnife } from "../../models/props/tool/AutoMovieArchetypeFoldingKnife";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeFoldingKnife.Dimension;

/** The estimated shares that give each detail whose author states none. */
export const FOLDING_KNIFE_LAWS: Readonly<
  Record<
    keyof AutoMovieArchetypeFoldingKnife.IDetail,
    IAutoMovieModelDeclaration.IArithmetic<Dimension>
  >
> = {
  bladeWidth: scaled(0.7, quantity("width")),
  slot: scaled(1.2, quantity("bladeThickness")),
  pinRadius: scaled(0.1, quantity("width")),
  spacerHeight: scaled(0.12, quantity("width")),
  edgeThickness: scaled(0.04, quantity("bladeThickness")),
  ricasso: scaled(0.12, quantity("blade")),
  pointLength: scaled(0.35, quantity("blade")),
  studStand: scaled(0.15, quantity("thickness")),
};
