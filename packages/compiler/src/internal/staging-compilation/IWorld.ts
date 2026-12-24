import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";

/** A movement of all bodies beside the one that is played, which some frames are read from. */
export interface IWorld {
  /** The staging as this movement plays it, at the seconds of the played one. */
  readonly timed: ITimed;

  /** The movement. */
  readonly movement: IMovement;
}
