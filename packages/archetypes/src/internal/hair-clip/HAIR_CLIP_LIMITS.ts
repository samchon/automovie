import type { IAutoMovieModelChoice } from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../models/props/equipment/AutoMovieArchetypeHairClip";
import { wornLimit } from "../worn-shared/wornLimit";

/** The authored limits of each kind, which refuse the other's dimensions. */
export const HAIR_CLIP_LIMITS: IAutoMovieModelChoice<
  AutoMovieArchetypeHairClip.Dimension,
  AutoMovieArchetypeHairClip.Kind
>["options"] = {
  clawClip: {
    limits: {
      width: wornLimit("m", "A clip spans a lock of hair."),
      height: wornLimit("m", "A clip stands off the head."),
      depth: wornLimit("m", "The teeth are spread along the clip."),
      thickness: wornLimit("m", "A tooth has a diameter."),
      jawAngle: {
        required: true,
        minimum: 0,
        maximum: 45,
        open: "minimum",
        unit: "degrees",
        source: "A spring jaw opens by a small angle.",
      },
      mass: wornLimit("kg", "A weighed clip."),
    },
  },
  bobbyPin: {
    limits: {
      width: wornLimit("m", "The two prongs lie apart."),
      length: wornLimit("m", "A pin has a length."),
      thickness: wornLimit("m", "A wire has a diameter."),
      mass: wornLimit("kg", "A weighed pin."),
    },
  },
  headband: {
    limits: {
      width: wornLimit("m", "A band spans a head."),
      height: wornLimit("m", "A band rises over a head."),
      thickness: wornLimit("m", "A band has a diameter."),
      mass: wornLimit("kg", "A weighed band."),
    },
  },
};
