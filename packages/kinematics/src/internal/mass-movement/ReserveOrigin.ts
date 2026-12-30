/** The branch that establishes a signed infinite reserve at a particular load and cut side. */
export type ReserveOrigin =
  | "unloaded"
  | "unbounded"
  | "separated"
  | "normal"
  | "friction"
  | "twist"
  | "empty"
  | "equilibrium";
