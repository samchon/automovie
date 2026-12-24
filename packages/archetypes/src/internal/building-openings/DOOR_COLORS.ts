import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";

/** Authored colors of a door; none was matched to a product. */
export const DOOR_COLORS: Readonly<
  Record<AutoMovieArchetypeDoor.Colored, string>
> = {
  leaf: "#b08a60",
  frame: "#d8d2c4",
  metal: "#8a8d91",
  bolt: "#b08d57",
  keyway: "#1f1a12",
};
