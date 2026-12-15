import type { AutoMovieArchetypeSaloonDoor } from "../../architecture/building/AutoMovieArchetypeSaloonDoor";

/** A drawn saloon door opening and the dimensions it fixes. */
export interface ISaloonDoorOpening {
  name: AutoMovieArchetypeSaloonDoor.Opening | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeSaloonDoor.Dimension, number>>
  >;
}
