import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWalkPoleFrameHand } from "../pole-vault/IWalkPoleFrameHand";
import type { IWalkPoleFramePole } from "../pole-vault/IWalkPoleFramePole";

/**
 * The angle between the carrying forearm and the pole's way to its end with
 * the wrist at its neutral, degrees: the power grip's own angle, the pole
 * crossing the palm, read from the carrying hand's hold.
 * Parameter pole: The prop and its hands.
 * Returns: The angle, degrees in [0, 180].
 */
export function walkPoleFrameNeutral(pole: IWalkPoleFramePole): number {
  const hand: IWalkPoleFrameHand = pole.hands[0]!;
  const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    hand.held.rotation,
    pole.axis,
  );
  return (
    (Math.acos(
      Math.max(
        -1,
        Math.min(
          1,
          -AutoMovieEngineVector3.dot(
            hand.proximal,
            AutoMovieEngineVector3.normalize(along),
          ),
        ),
      ),
    ) *
      180) /
    Math.PI
  );
}
