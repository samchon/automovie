import type { IAutoMovieModelChoice } from "@automovie/interface";

import type { AutoMovieArchetypeEarbuds } from "../../models/props/instrument/AutoMovieArchetypeEarbuds";
import { wornLimit } from "../worn-shared/wornLimit";

/** The authored limits of each kind, which refuse the other's dimensions. */
export const EARBUDS_LIMITS: IAutoMovieModelChoice<
  AutoMovieArchetypeEarbuds.Dimension,
  AutoMovieArchetypeEarbuds.Kind
>["options"] = {
  earbud: {
    limits: {
      headDiameter: wornLimit("m", "A bud has a head."),
      tipDiameter: wornLimit("m", "A bud has an ear tip."),
      stemDiameter: wornLimit("m", "A stem has a diameter."),
      stemLength: wornLimit("m", "A stem has a length."),
      mass: wornLimit("kg", "A weighed bud."),
    },
  },
  chargingCase: {
    limits: {
      caseWidth: wornLimit("m", "A case has a width."),
      caseHeight: wornLimit("m", "A case has a height."),
      caseDepth: wornLimit("m", "A case has a depth."),
      lidHeight: wornLimit("m", "A lid has a height."),
      slotDiameter: wornLimit("m", "A slot takes a bud."),
      lidAngle: {
        required: true,
        minimum: 0,
        maximum: 105,
        open: "minimum",
        unit: "degrees",
        source: "A flip lid opens past upright.",
      },
      mass: wornLimit("kg", "A weighed case."),
    },
  },
};
