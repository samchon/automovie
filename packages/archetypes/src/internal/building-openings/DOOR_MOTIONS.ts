import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import type { IDoorMotion } from "./IDoorMotion";

/** How the leaf of each kind of door moves. */
export const DOOR_MOTIONS: Readonly<
  Record<AutoMovieArchetypeDoor.Kind, Readonly<IDoorMotion>>
> = {
  hinged: { name: "hinged door", joint: "hinge", runs: false, locks: true },
  sliding: { name: "sliding door", joint: "slide", runs: true, locks: false },
};
