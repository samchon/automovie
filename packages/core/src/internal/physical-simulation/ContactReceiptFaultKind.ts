/** The first failing requirement of a contact receipt. */
export type ContactReceiptFaultKind =
  | "identity"
  | "episode"
  | "geometric-impulse"
  | "geometric-samples"
  | "solver-impulse"
  | "sample";
