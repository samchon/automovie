import type { IConstructionSectionSample } from "./IConstructionSectionSample";
import type { IConstructionPointSample } from "./IConstructionPointSample";
import type { IConstructionJetSample } from "./IConstructionJetSample";

/** Ordered generating-chart sample before trimming or attachment. */
export type IConstructionSample =
  | IConstructionSectionSample
  | IConstructionPointSample
  | IConstructionJetSample;
