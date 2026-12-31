import type { HumanStageWitnessStage } from "./HumanStageWitnessStage";

/** Physical geometric defect located independently of the surface builder. */
export interface IHumanStageWitnessFinding {
  readonly stage: HumanStageWitnessStage;
  readonly kind:
    | "missingPart"
    | "reversedFace"
    | "invalidNormal"
    | "duplicateFace"
    | "degenerateFace"
    | "componentMismatch"
    | "missingRow"
    | "lostOpening"
    | "rimOrder"
    | "shiftedRing"
    | "extraShelf"
    | "openEdge"
    | "nonManifoldEdge"
    | "nonManifoldVertex"
    | "selfIntersection"
    | "eulerMismatch"
    | "stageDrift";
  readonly side: "left" | "right" | "midline";
  readonly feature: string;
  readonly detail: string;
  readonly measured: number;
  readonly limit: number;
}
