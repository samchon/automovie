import { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import type { deckWork } from "./deckWork";

/** How a disc jockey's body goes with each stage of a mix. The numbers are authored choices. */
export const DECK_POSES = {
  ear: { neck: [4, -8, 0], head: [4, -8, 0] },
  build: 12,
  // The raised arm pumps up on the beat and down after it.
  raised: [[0.3, 1.7, 0.4], [0.3, 1.4, 0.4]],
  drop: [{ type: "bounce", knee: 25, pitch: 4 }, Groove.nod({ degrees: 10 })],
} as const satisfies deckWork.IPoses;
