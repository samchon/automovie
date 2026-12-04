import type { IAutoMovieHumanLegReliefWindow } from "@automovie/interface";
import { AutoMovieHumanLegGirth } from "../../../generation/AutoMovieHumanLegGirth";

import { LATERAL_RISE } from "./LATERAL_RISE";

export const GASTROCNEMIUS_LATERAL_HEAD: IAutoMovieHumanLegReliefWindow.IWindow =
  {
    name: "leg.gastrocnemiusLateralHead",
    segment: "shank",
    share: AutoMovieHumanLegGirth.CALF_SITE - LATERAL_RISE,
    angle: 2.3562,
    halfStation: 1.2,
    halfAngle: 0.5,
    height: 0.05,
    axis: [-0.7071, 0, 0.7071],
  };
