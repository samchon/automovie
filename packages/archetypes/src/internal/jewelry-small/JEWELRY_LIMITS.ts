import type { IAutoMovieModelChoice } from "@automovie/interface";

import type { AutoMovieArchetypeJewelrySmall } from "../../models/props/equipment/AutoMovieArchetypeJewelrySmall";
import { wornLimit } from "../worn-shared/wornLimit";

/** The authored limits of each kind, which refuse the other's dimensions. */
export const JEWELRY_LIMITS: IAutoMovieModelChoice<
  AutoMovieArchetypeJewelrySmall.Dimension,
  AutoMovieArchetypeJewelrySmall.Kind
>["options"] = {
  earring: {
    limits: {
      hoopDiameter: wornLimit("m", "A hoop passes a lobe."),
      dropLength: wornLimit("m", "A drop hangs below the hoop."),
      stoneDiameter: wornLimit("m", "A stone has a diameter."),
      wire: wornLimit("m", "A wire has a diameter."),
      mass: wornLimit("kg", "A weighed earring."),
    },
  },
  bracelet: {
    limits: {
      diameter: wornLimit("m", "A bangle goes round a wrist."),
      wire: wornLimit("m", "A bangle has a diameter across."),
      mass: wornLimit("kg", "A weighed bracelet."),
    },
  },
  decorativeHairpin: {
    limits: {
      length: wornLimit("m", "A pin has a length."),
      wire: wornLimit("m", "A wire has a diameter."),
      ornamentDiameter: wornLimit("m", "An ornament has a diameter."),
      mass: wornLimit("kg", "A weighed pin."),
    },
  },
};
