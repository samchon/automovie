import type { IAutoMovieHumanLegReliefWindow } from "@automovie/interface";
import { AutoMovieHumanLegGirth } from "../../../generation/AutoMovieHumanLegGirth";

export const GASTROCNEMIUS_MEDIAL_HEAD: IAutoMovieHumanLegReliefWindow.IWindow =
  {
    name: "leg.gastrocnemiusMedialHead",
    segment: "shank",
    share: AutoMovieHumanLegGirth.CALF_SITE,
    angle: 4.2761,
    halfStation: 1.6,
    halfAngle: 0.6,
    height: 0.08,
    axis: [-0.4226, 0, -0.9063],
  };
