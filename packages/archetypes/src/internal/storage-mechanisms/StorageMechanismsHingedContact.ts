/**
 * The contact ids hinged builds or reads.
 */
export type StorageMechanismsHingedContact =
  | "push"
  | "top"
  | `shelf${number}`
  | "leftDoor"
  | "rightDoor"
  | "leftPull"
  | "rightPull"
  | "door";
