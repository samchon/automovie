import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { CLAY_WORKPIECE_UNITS } from "./CLAY_WORKPIECE_UNITS";

/**
 * The limits of each form's measurements. A form refuses a measurement that
 * only the other form has.
 */
export const CLAY_WORKPIECE_OPTIONS: Readonly<
  Record<
    AutoMovieArchetypeClayWorkpiece.Kind,
    IAutoMovieModelOption<AutoMovieArchetypeClayWorkpiece.Dimension>
  >
> = {
  mound: {
    limits: authoredLimits(CLAY_WORKPIECE_UNITS, {
      baseDiameter: "The lump sticks to the wheel over its base.",
      bellyDiameter: "The hands press the lump where it is widest.",
      height: "The lump rises above the wheel.",
      mass: "The clay weighs something.",
    }),
  },
  vessel: {
    limits: authoredLimits(CLAY_WORKPIECE_UNITS, {
      baseDiameter: "The vessel sticks to the wheel over its base.",
      bellyDiameter: "The hands press the wall where it is widest.",
      rimDiameter: "The vessel opens at its rim.",
      height: "The wall rises above the wheel.",
      wallThickness: "The fingers thin the wall between them.",
      floorThickness: "The vessel has a floor.",
      mass: "The clay weighs something.",
    }),
  },
};
