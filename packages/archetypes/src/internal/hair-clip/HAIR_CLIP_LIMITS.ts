import type { IAutoMovieModelChoice } from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { HAIR_CLIP_UNITS } from "./HAIR_CLIP_UNITS";

/** The authored limits of each kind, which refuse the other's dimensions. */
export const HAIR_CLIP_LIMITS: IAutoMovieModelChoice<
  AutoMovieArchetypeHairClip.Dimension,
  AutoMovieArchetypeHairClip.Kind
>["options"] = {
  clawClip: {
    limits: {
      ...authoredLimits(HAIR_CLIP_UNITS, {
        width: "A clip spans a lock of hair.",
        height: "A clip stands off the head.",
        depth: "The teeth are spread along the hinge.",
        thickness: "A tooth has a diameter.",
        mass: "A clip has a weight.",
      }),
      jawAngle: {
        required: true,
        minimum: 0,
        maximum: 45,
        open: "minimum",
        unit: "degrees",
        source: "Each wing turns until the two meet over the hinge.",
      },
    },
  },
  bobbyPin: {
    limits: authoredLimits(HAIR_CLIP_UNITS, {
      width: "The two prongs lie apart.",
      length: "A pin has a length.",
      thickness: "A wire has a diameter.",
      mass: "A pin has a weight.",
    }),
  },
  headband: {
    limits: authoredLimits(HAIR_CLIP_UNITS, {
      width: "A band leaves room for a head.",
      height: "A band rises over a head.",
      thickness: "A band has a diameter.",
      mass: "A band has a weight.",
    }),
  },
};
