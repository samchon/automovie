import type { AutoMovieArchetypeBeverageSingleUse } from "../../models/props/container/AutoMovieArchetypeBeverageSingleUse";

/** The build of a lid and of a can's opening, authored; no product was measured. */
export const BEVERAGE_SINGLE_USE_BUILD: AutoMovieArchetypeBeverageSingleUse.IBuilds =
  {
    lid: { color: "#2d2a28", skirt: 0.4, spout: 0.4 },
    can: {
      bodyColor: "#b9bcc2",
      endColor: "#cfd2d6",
      flapColor: "#c3c6cb",
      tabColor: "#d4d7db",
      mouth: { centre: 0.52, across: 0.42, along: 0.34 },
      lift: 60,
      fold: 90,
    },
  };
