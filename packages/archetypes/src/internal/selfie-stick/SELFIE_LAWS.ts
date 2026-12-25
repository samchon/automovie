import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSelfieStick } from "../../models/props/equipment/AutoMovieArchetypeSelfieStick";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeSelfieStick.Dimension;

const share = (
  of: AutoMovieArchetypeSelfieStick.MainDimension | "headDiameter",
  part: number,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> =>
  scaled<Dimension>(part, quantity<Dimension>(of));

/** Estimated shares that the lesser sizes take while the author states none. */
export const SELFIE_LAWS: Readonly<
  Record<
    AutoMovieArchetypeSelfieStick.LesserDimension,
    IAutoMovieModelDeclaration.IArithmetic<Dimension>
  >
> = {
  tubeWall: share("shaftDiameter", 0.04),
  tubePlay: share("shaftDiameter", 0.01),
  gripFloor: share("gripLength", 0.05),
  headDiameter: share("shaftDiameter", 0.9),
  headSeat: share("headDiameter", 0.1),
  backWidth: share("clampWidth", 0.6),
  bevel: share("jawThickness", 0.15),
  buttonPlace: share("gripLength", 0.8),
  buttonHeight: share("buttonDiameter", 0.3),
  buttonSeat: share("buttonDiameter", 0.2),
  strapWidth: share("strapRadius", 0.2),
  strapThickness: share("strapRadius", 0.04),
};
