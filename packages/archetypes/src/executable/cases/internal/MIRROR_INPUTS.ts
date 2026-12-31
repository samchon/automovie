import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

/** Installation and scale readings for the two test specimens. */
export const MIRROR_INPUTS = {
  wall: {
    kind: "wall", bottom: 40 * AutoMovieArchetypeUnits.INCH, mass: 9,
  },
  cheval: {
    kind: "cheval", panel: 0.03, foot: 0.04, mass: 10,
  },
} as const;
