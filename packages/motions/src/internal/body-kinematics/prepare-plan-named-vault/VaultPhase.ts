/** Anatomical constraints that change as a vault takes weight or clears an edge. */
export type VaultPhase =
  | "ground"
  | "fold"
  | "rise"
  | "cross"
  | "reach"
  | "split"
  | "free";
