/** Phases of a hand working a mechanism: reach, settle, work, hold and return. */
export type OperatePhase =
  | "reach"
  | "ready"
  | "strokeStart"
  | "strokeEnd"
  | "relax";
