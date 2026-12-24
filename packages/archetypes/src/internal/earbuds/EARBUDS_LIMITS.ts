import type { IAutoMovieModelChoice } from "@automovie/interface";

import type { AutoMovieArchetypeEarbuds } from "../../models/props/instrument/AutoMovieArchetypeEarbuds";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { EARBUDS_UNITS } from "./EARBUDS_UNITS";

/** The authored limits of each kind, which report the other's dimensions. */
export const EARBUDS_LIMITS: IAutoMovieModelChoice<
  AutoMovieArchetypeEarbuds.Dimension,
  AutoMovieArchetypeEarbuds.Kind
>["options"] = {
  earbud: {
    limits: authoredLimits(EARBUDS_UNITS, {
      headDiameter: "A bud has a head.",
      tipDiameter: "A bud has an ear tip.",
      stemDiameter: "A stem has a diameter.",
      stemLength: "A stem has a length.",
      mass: "A bud has a weight.",
    }),
  },
  chargingCase: {
    limits: {
      ...authoredLimits(EARBUDS_UNITS, {
        caseWidth: "A case has a width.",
        caseHeight: "A case has a height.",
        caseDepth: "A case has a depth.",
        lidHeight: "A lid has a height.",
        slotDiameter: "A pocket takes a bud.",
        mass: "A case has a weight.",
      }),
      lidAngle: {
        required: true,
        minimum: 0,
        maximum: 180,
        open: "minimum",
        unit: "degrees",
        source: "A flip lid opens until it lies beside the case.",
      },
    },
  },
};
