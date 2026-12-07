import type { IAutoMovieMotionHumanPropReader } from "@automovie/interface";

import type { IHumanPerformancePropMaterial } from "../../human-performance-reading/IHumanPerformancePropMaterial";
import { HUMAN_PERFORMANCE_PROP_MATERIAL } from "./HUMAN_PERFORMANCE_PROP_MATERIAL";

export interface IHumanPerformancePropMaterialReader
  extends IAutoMovieMotionHumanPropReader {
  [HUMAN_PERFORMANCE_PROP_MATERIAL]?: IHumanPerformancePropMaterial;
}
