import type { AutoMovieGeometryFrameRuleOperations as Rule } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { relayFramePlaces } from "./relayFramePlaces";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Place a frame at the origin of `place` with the attitude of `attitude` and propagate their
 * decoupled linear and angular velocity Jacobians.
 *
 * @reference [R. M. Murray, Z. Li, and S. S. Sastry, A Mathematical Introduction to Robotic Manipulation (CRC Press, 1994), Ch. 2.4]: rigid-body frame composition and linear/angular velocity transport.
 */
export function placeAligned(
  place: Rule.IFramePlace,
  attitude: Rule.IFramePlace,
): Rule.IFramePlace {
  return relayFramePlaces(
    {
      position: place.at.position,
      rotation: attitude.at.rotation,
    },
    [
      {
        of: place,
        rule: ({ linear }) => ({ linear, angular: NONE }),
      },
      {
        of: attitude,
        rule: ({ angular }) => ({ linear: NONE, angular }),
      },
    ],
  );
}
