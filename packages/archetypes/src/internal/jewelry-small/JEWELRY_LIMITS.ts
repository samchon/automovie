import type { IAutoMovieModelChoice } from "@automovie/interface";

import type { AutoMovieArchetypeJewelrySmall } from "../../models/props/equipment/AutoMovieArchetypeJewelrySmall";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { JEWELRY_UNITS } from "./JEWELRY_UNITS";

/** The authored limits of each kind, which report the other's dimensions. */
export const JEWELRY_LIMITS: IAutoMovieModelChoice<
  AutoMovieArchetypeJewelrySmall.Dimension,
  AutoMovieArchetypeJewelrySmall.Kind
>["options"] = {
  earring: {
    limits: {
      ...authoredLimits<AutoMovieArchetypeJewelrySmall.Dimension>(JEWELRY_UNITS, {
      hoopDiameter: "A hoop passes through a lobe.",
      dropLength: "A drop hangs below the hoop.",
      stoneDiameter: "A stone has a diameter.",
      wire: "A wire has a diameter.",
      mass: "An earring has a weight.",
    }),
      swing: {
        required: true,
        minimum: 0,
        maximum: 90,
        open: "both",
        unit: "degrees",
        source: "The drop hangs below its hoop all the way.",
      },
    },
  },
  bracelet: {
    limits: authoredLimits(JEWELRY_UNITS, {
      diameter: "A bangle goes round a wrist.",
      wire: "A bangle has a diameter across.",
      mass: "A bracelet has a weight.",
    }),
  },
  decorativeHairpin: {
    limits: authoredLimits(JEWELRY_UNITS, {
      length: "A pin has a length.",
      wire: "A wire has a diameter.",
      ornamentDiameter: "An ornament has a diameter.",
      mass: "A pin has a weight.",
    }),
  },
};
