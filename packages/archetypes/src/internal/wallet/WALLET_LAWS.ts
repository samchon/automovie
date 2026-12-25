import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWallet } from "../../models/props/equipment/AutoMovieArchetypeWallet";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeWallet.Dimension;

const share = (
  of: Dimension,
  part: number,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> =>
  scaled<Dimension>(part, quantity<Dimension>(of));

/** Estimated shares that the lesser sizes take while the author states none. */
export const WALLET_LAWS: Readonly<
  Record<
    AutoMovieArchetypeWallet.LesserDimension,
    IAutoMovieModelDeclaration.IArithmetic<Dimension>
  >
> = {
  leather: share("thickness", 0.08),
  cardGap: share("thickness", 0.05),
  seam: share("width", 0.02),
  corner: share("height", 0.05),
  pocketWidth: scaled<Dimension>(
    0.84,
    difference<Dimension>(quantity("width"), quantity("leather")),
  ),
  pocketHeight: share("height", 0.6),
  pocketDrop: share("height", 0.1),
  bevel: share("leather", 0.2),
  spineBulge: share("thickness", 0.2),
};
