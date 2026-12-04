/**
 * The contact ids sliding builds or reads.
 */
export type SlidingContact =
  | "push"
  | "top"
  | `drawer${number}`
  | `pull${number}`;
