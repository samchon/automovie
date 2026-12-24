import { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";

/** What the head and the shoulders do over the steps of a Charleston. The degrees are authored choices. */
export const CHARLESTON_MOVES: readonly Groove.IMove[] = [
  Groove.nod({ degrees: 6 }),
  Groove.shoulders({ degrees: 5 }),
];
