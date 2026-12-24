import type { IAutoMovieModelChoice } from "@automovie/interface";

import type { AutoMovieArchetypeNecktie } from "../../models/props/equipment/AutoMovieArchetypeNecktie";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { NECKTIE_UNITS } from "./NECKTIE_UNITS";

/**
 * The authored limits of each kind, which report the other's dimensions. Each
 * builder adds the laws of its own open sizes.
 */
export const NECKTIE_LIMITS: IAutoMovieModelChoice<
  AutoMovieArchetypeNecktie.Dimension,
  AutoMovieArchetypeNecktie.Kind
>["options"] = {
  necktie: {
    limits: authoredLimits(NECKTIE_UNITS, {
      length: "A tie has a length.",
      bladeWidth: "The wide blade has a width.",
      tailWidth: "The narrow tail has a width.",
      knotDrop: "A loosened knot slides down.",
      knotSize: "A knot has a size.",
      collarRadius: "A loop goes round a neck.",
      thickness: "The cloth has a thickness.",
      mass: "A weighed tie.",
    }),
  },
  bowtie: {
    limits: authoredLimits(NECKTIE_UNITS, {
      wingSpan: "Two wings have a span.",
      wingHeight: "A wing has a height.",
      knotSize: "A knot has a size.",
      collarRadius: "A band goes round a neck.",
      thickness: "The cloth has a thickness.",
      mass: "A weighed bow tie.",
    }),
  },
};
