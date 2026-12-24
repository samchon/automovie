import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

import type { IHandPlace } from "./IHandPlace";
import { handPlace } from "./handPlace";

/**
 * The place of a hand whose back is turned to the performer's own eyes, as one reads a
 * wristwatch. It is for the `handBack` surface.
 *
 * @param side The hand.
 * @param place Where the hand is held and where its fingers point, as near as the eyes
 *   allow.
 * @returns The frame, read live, so the back of the hand follows the head.
 */
export function readPlace(
  side: AutoMovieHumanSide,
  place: Omit<IHandPlace, "palm">,
): IAutoMovieMotionFrameTarget {
  const at: IAutoMovieMotionFrameTarget = handPlace(
    side,
    { ...place, palm: { x: 0, y: -1, z: 0 } },
    "handBack",
  );
  return {
    type: "aimed",
    at,
    toward: { type: "site", site: "noseBridge" },
    roll: at,
  };
}
