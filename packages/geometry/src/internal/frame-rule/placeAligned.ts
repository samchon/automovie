import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFramePlace } from "./IFramePlace";
import type { IRuledFrame } from "./IRuledFrame";
import { relayFrames } from "./relayFrames";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Place a frame at the origin of `place`, which bears it, with the attitude of `attitude`. It moves
 * with the first and turns with the second.
 *
 * @reference [R. M. Murray, Z. Li, and S. S. Sastry, A Mathematical Introduction to Robotic Manipulation (CRC Press, 1994), Ch. 2.4]: rigid-body frame composition and linear/angular velocity transport.
 */
export function placeAligned(
  place: IFramePlace,
  attitude: IFramePlace,
): IRuledFrame {
  const value: IFramePlace = relayFrames(
    { position: place.at.position, rotation: attitude.at.rotation },
    [
      { of: place, rule: ({ linear }) => ({ linear, angular: NONE }) },
      { of: attitude, rule: ({ angular }) => ({ linear: NONE, angular }) },
    ],
  );
  return { value, shares: [1, 0], doubt: null };
}
