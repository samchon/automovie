import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";

/** The door sizes read, metres, by the standard's or the maker's name. */
export interface IDoorSizes {
  width: Readonly<
    Record<
      AutoMovieArchetypeDoor.Width,
      IAutoMovieModelOption<AutoMovieArchetypeDoor.Dimension>
    >
  >;
  height: Readonly<
    Record<
      AutoMovieArchetypeDoor.Height,
      IAutoMovieModelOption<AutoMovieArchetypeDoor.Dimension>
    >
  >;
  thickness: Readonly<
    Record<
      AutoMovieArchetypeDoor.Thickness,
      IAutoMovieModelOption<AutoMovieArchetypeDoor.Dimension>
    >
  >;
  backset: Readonly<
    Record<
      AutoMovieArchetypeDoor.Backset,
      IAutoMovieModelOption<AutoMovieArchetypeDoor.Dimension>
    >
  >;
  lever: Readonly<
    Record<
      AutoMovieArchetypeDoor.Lever,
      IAutoMovieModelOption<AutoMovieArchetypeDoor.Dimension>
    >
  >;
}
