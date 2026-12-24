import { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import type { IDanceRoutine } from "./IDanceRoutine";

/** The head and the shoulders of somebody who listens. */
export const HEAD_BOB: IDanceRoutine = {
  beats: 2,
  moves: [
    Groove.nod({ degrees: 12 }),
    Groove.shoulders({ degrees: 4, together: true, pattern: [0.6, 1] }),
  ],
};
