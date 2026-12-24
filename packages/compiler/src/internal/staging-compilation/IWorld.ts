import type { IFoundTouch } from "./IFoundTouch";
import type { ILooseCourse } from "./ILooseCourse";
import type { ILooseRequest } from "./ILooseRequest";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";

/** A movement of all bodies beside the one that is played, which some frames are read from. */
export interface IWorld {
  /** The staging as this movement plays it, at the seconds of the played one. */
  readonly timed: ITimed;

  /** The movement. */
  readonly movement: IMovement;

  /** What moved by itself in it. */
  readonly loose: readonly ILooseCourse[];

  /** The requests of its plan, by which a run is ended at a second. */
  readonly requests: readonly ILooseRequest[];

  /** The touches of its bodies that no statement foresaw, those of earlier legs among them. */
  readonly touches: readonly IFoundTouch[];

  /** Whether its touches still changed when the rounds for them were used up. */
  readonly isOpen: boolean;
}
