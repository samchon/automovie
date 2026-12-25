import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";

/**
 * The door dimensions, plus the optional deadbolt's cylinder, thumbturn and
 * turn, metres and degrees.
 */
export type DoorDrawDimension =
  | AutoMovieArchetypeDoor.Dimension
  | "deadboltRise"
  | "deadboltCylinderDiameter"
  | "deadboltCylinderProjection"
  | "deadboltThumbturnLength"
  | "deadboltTurn";
