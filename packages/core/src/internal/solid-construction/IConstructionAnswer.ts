import type { IConstructionSectionAnswer } from "./IConstructionSectionAnswer";
import type { IConstructionPointAnswer } from "./IConstructionPointAnswer";
import type { IConstructionJetAnswer } from "./IConstructionJetAnswer";

/** Ordered generating-chart answer before trimming or attachment. */
export type IConstructionAnswer =
  | IConstructionSectionAnswer
  | IConstructionPointAnswer
  | IConstructionJetAnswer;
