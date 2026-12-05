/**
 * The contact ids sliding builds or reads.
 */
export type StorageMechanismsSlidingContact =
  | "push"
  | "top"
  | `drawer${number}`
  | `pull${number}`;
