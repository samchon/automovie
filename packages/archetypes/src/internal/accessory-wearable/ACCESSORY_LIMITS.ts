import type { IAutoMovieModelChoice } from "@automovie/interface";

import type { AutoMovieArchetypeAccessoryWearable } from "../../models/props/equipment/AutoMovieArchetypeAccessoryWearable";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { ACCESSORY_UNITS } from "./ACCESSORY_UNITS";

const STRAP = {
  width: "A strap has a width.",
  buckleWidth: "A buckle spans the strap.",
  thickness: "A strap has a thickness.",
  mass: "A belt has a weight.",
} as const;

/** The authored limits of each form, which refuse the other's dimensions. */
export const ACCESSORY_LIMITS: IAutoMovieModelChoice<
  AutoMovieArchetypeAccessoryWearable.Dimension,
  AutoMovieArchetypeAccessoryWearable.Kind
>["options"] = {
  belt: {
    limits: authoredLimits(ACCESSORY_UNITS, {
      length: "An open belt has a length.",
      ...STRAP,
    }),
  },
  fastenedBelt: {
    limits: authoredLimits(ACCESSORY_UNITS, {
      breadth: "A closed belt leaves room from side to side.",
      depth: "A closed belt leaves room from front to back.",
      ...STRAP,
    }),
  },
};
