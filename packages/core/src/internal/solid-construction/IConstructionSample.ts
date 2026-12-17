import type { IConstructionJetSample } from "./IConstructionJetSample";
import type { IConstructionPointSample } from "./IConstructionPointSample";
import type { IConstructionSectionSample } from "./IConstructionSectionSample";

/** Ordered generating-chart sample before trimming or attachment. */
export type IConstructionSample =
  | IConstructionSectionSample
  | IConstructionPointSample
  | IConstructionJetSample;
