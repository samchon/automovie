import type { IAutoMovieMotionHumanPropReader } from "@automovie/interface";

import { HUMAN_PERFORMANCE_PROP_MATERIAL } from "./HUMAN_PERFORMANCE_PROP_MATERIAL";
import type { IHumanPerformancePropMaterial } from "../../human-performance-reading/IHumanPerformancePropMaterial";

export interface IHumanPerformancePropMaterialReader
  extends IAutoMovieMotionHumanPropReader {
  [HUMAN_PERFORMANCE_PROP_MATERIAL]?: IHumanPerformancePropMaterial;
}
