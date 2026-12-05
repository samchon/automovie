import { AutoMovieEngineVector3 } from "@automovie/engine";

const RULES: string =
  "World Aquatics June 2025, Part Six Appendix 4 §20.4.2: https://resources.fina.org/fina/document/2025/07/01/ed3110a4-2291-411d-8526-6f641bd9237a/Competition-Regulations_June-2025_Clean-updated-01.07.2025-.pdf";

const v: typeof AutoMovieEngineVector3.create = AutoMovieEngineVector3.create;

export const AutoMovieArchetypeWaterPoloGoalData = {
  RULES,
  v,
} as const;
