import type { IResult } from "../../human-performance-aim/prepare-human-context/IResult";

/** First condition preventing reuse, or the final guard that rejected it. */
export type MotionSettlementCause =
  | NonNullable<ReturnType<IResult["settlementDependency"]>>
  | "attempted"
  | "settledRead"
  | "basis"
  | "dependentPlan"
  | "offset"
  | "savedPlacement"
  | "liveInput"
  | "propAdmission"
  | "propBaseline"
  | "overlay"
  | "propRecheck"
  | "admissionRecheck"
  | "overlayRecheck"
  | "readRecheck";
