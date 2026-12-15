import type { AutoMovieArchetypeDoor } from "../../architecture/building/AutoMovieArchetypeDoor";
import type { DoorSizesDataFigures } from "./DoorSizesDataFigures";

/** The door sizes read, metres, keyed by each standard's or maker's choice. */
export interface IDoorSizes {
  width: Readonly<Record<AutoMovieArchetypeDoor.Width, DoorSizesDataFigures>>;
  height: Readonly<
    Record<AutoMovieArchetypeDoor.Height, DoorSizesDataFigures>
  >;
  thickness: Readonly<
    Record<AutoMovieArchetypeDoor.Thickness, DoorSizesDataFigures>
  >;
  backset: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeDoor.Hardware | "sliding",
        Readonly<Record<AutoMovieArchetypeDoor.Backset, DoorSizesDataFigures>>
      >
    >
  >;
  lever: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeDoor.Hardware | "sliding",
        Readonly<Record<AutoMovieArchetypeDoor.Lever, DoorSizesDataFigures>>
      >
    >
  >;
}
