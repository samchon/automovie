import type { IEnvironmentRoomSide } from "./IEnvironmentRoomSide";
import type { IEnvironmentTaken } from "./IEnvironmentTaken";

/** A room inside its walls, in the frame of the room's anchor. */
export interface IEnvironmentRoom {
  /** Faces of the outer walls, joined end to end, counterclockwise. */
  readonly outer: readonly IEnvironmentRoomSide[];

  /** Faces of the walls about each hole of the room, joined clockwise. */
  readonly holes: readonly (readonly IEnvironmentRoomSide[])[];

  /** The flights that stand on its floor or come up through it. */
  readonly taken: readonly IEnvironmentTaken[];
}
