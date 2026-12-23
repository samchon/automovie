import { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";

/** How a player's body goes with the music where the author names no moves. The degrees are authored choices. */
export const PERFORMANCE_MOVES = {
  /** The trunk sways from beat to beat and the head nods on one and three. */
  guitar: [
    { type: "joints", angles: { spine: [2, 4, 0] }, other: { spine: [2, -4, 0] } },
    Groove.nod({ degrees: 8, pattern: [1, 0, 0.6, 0] }),
  ],

  /** The head marks every beat and the shoulders the backbeat. */
  drums: [
    Groove.nod({ degrees: 7 }),
    Groove.shoulders({ degrees: 5, together: true, pattern: [0, 1] }),
  ],

  /** A quiet lean into the first beat of the bar and away from the third. */
  cello: [
    { type: "joints", angles: { spine: [4, 2, 0], head: [3, 0, 4] }, other: { spine: [-1, -2, 0] }, pattern: [1, 0, 1, 0] },
  ],

  /** The knees give, the shoulders take turns and the head nods. */
  deck: [
    { type: "bounce", knee: 12, pitch: 2 },
    Groove.shoulders({ degrees: 5 }),
    Groove.nod({ degrees: 9 }),
  ],
} as const satisfies Readonly<Record<string, readonly Groove.IMove[]>>;
