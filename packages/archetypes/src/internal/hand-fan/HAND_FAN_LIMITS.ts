import type { IAutoMovieModelChoice } from "@automovie/interface";

import type { AutoMovieArchetypeHandFan } from "../../models/props/equipment/AutoMovieArchetypeHandFan";
import { wornLimit } from "../worn-shared/wornLimit";

type Dimension = AutoMovieArchetypeHandFan.Dimension;

/** The authored limits of each kind, which refuse the other's dimensions. */
export const HAND_FAN_LIMITS: IAutoMovieModelChoice<
  Dimension,
  AutoMovieArchetypeHandFan.Kind
>["options"] = {
  folding: {
    limits: {
      radius: wornLimit("m", "A rib has a length."),
      ribWidth: wornLimit("m", "A rib has a width."),
      leafWidth: wornLimit("m", "A leaf panel has a width."),
      thickness: wornLimit("m", "A stacked rib has a thickness."),
      openAngle: {
        required: true,
        minimum: 0,
        maximum: 180,
        open: "minimum",
        unit: "degrees",
        source: "A spread fan opens at most to a half turn.",
      },
      mass: wornLimit("kg", "A weighed fan."),
    },
  },
  paddle: {
    limits: {
      handleLength: wornLimit("m", "A handle has a length."),
      handleDiameter: wornLimit("m", "A handle has a diameter."),
      bladeRadius: wornLimit("m", "A blade has a radius."),
      thickness: wornLimit("m", "A blade has a thickness."),
      mass: wornLimit("kg", "A weighed fan."),
    },
  },
};
