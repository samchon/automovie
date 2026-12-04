/**
 * The contact ids hinged builds or reads.
 */
export type HingedContact =
  | "push"
  | "top"
  | `shelf${number}`
  | "leftDoor"
  | "rightDoor"
  | "leftPull"
  | "rightPull"
  | "door";
