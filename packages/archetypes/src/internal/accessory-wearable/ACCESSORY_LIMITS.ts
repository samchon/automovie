import type { IAutoMovieModelChoice } from "@automovie/interface";

import type { AutoMovieArchetypeAccessoryWearable } from "../../models/props/equipment/AutoMovieArchetypeAccessoryWearable";
import { wornLimit } from "../worn-shared/wornLimit";

/** The authored limits of each kind, which refuse the other's dimensions. */
export const ACCESSORY_LIMITS: IAutoMovieModelChoice<
  AutoMovieArchetypeAccessoryWearable.Dimension,
  AutoMovieArchetypeAccessoryWearable.Kind
>["options"] = {
  sock: {
    limits: {
      footLength: wornLimit("m", "A sock covers a foot's length."),
      legLength: wornLimit("m", "A sock rises a length above the ankle."),
      ankleDiameter: wornLimit("m", "A sock goes round an ankle."),
      thickness: wornLimit("m", "The knit has a thickness."),
      mass: wornLimit("kg", "A weighed sock."),
    },
  },
  belt: {
    limits: {
      length: wornLimit("m", "A belt has a length."),
      width: wornLimit("m", "A strap has a width."),
      buckleWidth: wornLimit("m", "A buckle has a width."),
      thickness: wornLimit("m", "A strap has a thickness."),
      mass: wornLimit("kg", "A weighed belt."),
    },
  },
};
