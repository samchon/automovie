import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";

/**
 * The door dimensions, plus the clear width of a hinged door at its swing and
 * the optional deadbolt's cylinder, thumbturn and turn, metres and degrees.
 */
export type DoorDrawDimension =
  | AutoMovieArchetypeDoor.Dimension
  | "opening"
  | "deadboltRise"
  | "deadboltCylinderDiameter"
  | "deadboltCylinderProjection"
  | "deadboltThumbturnLength"
  | "deadboltTurn";
