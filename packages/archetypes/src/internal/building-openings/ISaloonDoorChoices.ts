import type { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";

/** The discrete choices a pair of saloon doors is made by. */
export interface ISaloonDoorChoices {
  /** The catalogue opening. */
  size: AutoMovieArchetypeSaloonDoor.Opening;
}
