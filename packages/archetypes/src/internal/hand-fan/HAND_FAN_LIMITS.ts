import type { IAutoMovieModelChoice } from "@automovie/interface";

import type { AutoMovieArchetypeHandFan } from "../../models/props/equipment/AutoMovieArchetypeHandFan";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { HAND_FAN_UNITS } from "./HAND_FAN_UNITS";

/** The authored limits of each kind, which report the other's dimensions. */
export const HAND_FAN_LIMITS: IAutoMovieModelChoice<
  AutoMovieArchetypeHandFan.Dimension,
  AutoMovieArchetypeHandFan.Kind
>["options"] = {
  folding: {
    limits: {
      ...authoredLimits(HAND_FAN_UNITS, {
        radius: "A blade has a length.",
        ribWidth: "A blade's stick has a width.",
        leafWidth: "A blade's tip has a width.",
        thickness: "A stacked blade has a thickness.",
        mass: "A fan has a weight.",
      }),
      openAngle: {
        required: true,
        minimum: 0,
        maximum: 180,
        open: "minimum",
        unit: "degrees",
        source: "A hand fan opens at most to a half turn.",
      },
    },
  },
  paddle: {
    limits: authoredLimits(HAND_FAN_UNITS, {
      handleLength: "A handle has a length.",
      handleDiameter: "A handle has a diameter.",
      bladeRadius: "A blade has a radius.",
      thickness: "A blade has a thickness.",
      mass: "A fan has a weight.",
    }),
  },
};
