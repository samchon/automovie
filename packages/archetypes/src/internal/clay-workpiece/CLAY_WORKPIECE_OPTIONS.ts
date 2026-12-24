import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { CLAY_WORKPIECE_UNITS } from "./CLAY_WORKPIECE_UNITS";

/** The limits every stage shares: one lump of clay keeps one set of measures. */
const STAGE: IAutoMovieModelOption<AutoMovieArchetypeClayWorkpiece.Dimension> =
  {
    limits: authoredLimits(CLAY_WORKPIECE_UNITS, {
      baseDiameter: "The clay sticks to the wheel over its base.",
      bellyDiameter: "The hands press the clay where it is widest.",
      rimDiameter: "The clay ends in a rim or a crown.",
      floorDiameter: "The hollow has a floor.",
      hollowDiameter: "The fingers work inside the hollow.",
      mouthDiameter: "The hollow opens at the rim.",
      height: "The clay rises above the wheel.",
      floorThickness: "The clay under the hollow has a thickness.",
      mass: "The clay weighs something.",
    }),
  };

/** The limits of each stage's measurements. */
export const CLAY_WORKPIECE_OPTIONS: Readonly<
  Record<
    AutoMovieArchetypeClayWorkpiece.Kind,
    IAutoMovieModelOption<AutoMovieArchetypeClayWorkpiece.Dimension>
  >
> = { mound: STAGE, opened: STAGE, cylinder: STAGE, vessel: STAGE };
