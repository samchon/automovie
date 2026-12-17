import type { IConstructionJetAnswer } from "./IConstructionJetAnswer";
import type { IConstructionPointAnswer } from "./IConstructionPointAnswer";
import type { IConstructionSectionAnswer } from "./IConstructionSectionAnswer";

/** Ordered generating-chart answer before trimming or attachment. */
export type IConstructionAnswer =
  | IConstructionSectionAnswer
  | IConstructionPointAnswer
  | IConstructionJetAnswer;
