import type { IAutoMovieModelChoice } from "@automovie/interface";

import type { AutoMovieArchetypeNecktie } from "../../models/props/equipment/AutoMovieArchetypeNecktie";
import { wornLimit } from "../worn-shared/wornLimit";

/** The authored limits of each kind, which refuse the other's dimensions. */
export const NECKTIE_LIMITS: IAutoMovieModelChoice<
  AutoMovieArchetypeNecktie.Dimension,
  AutoMovieArchetypeNecktie.Kind
>["options"] = {
  necktie: {
    limits: {
      length: wornLimit("m", "A tie has a length."),
      bladeWidth: wornLimit("m", "The wide blade has a width."),
      tailWidth: wornLimit("m", "The narrow tail has a width."),
      knotDrop: wornLimit("m", "A loosened knot slides down."),
      knotSize: wornLimit("m", "A knot has a size."),
      collarRadius: wornLimit("m", "A loop goes round a neck."),
      thickness: wornLimit("m", "The cloth has a thickness."),
      mass: wornLimit("kg", "A weighed tie."),
    },
  },
  bowtie: {
    limits: {
      wingSpan: wornLimit("m", "Two wings have a span."),
      wingHeight: wornLimit("m", "A wing has a height."),
      knotSize: wornLimit("m", "A knot has a size."),
      collarRadius: wornLimit("m", "A band goes round a neck."),
      thickness: wornLimit("m", "The cloth has a thickness."),
      mass: wornLimit("kg", "A weighed bow tie."),
    },
  },
};
