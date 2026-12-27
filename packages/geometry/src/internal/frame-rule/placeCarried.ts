import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  inverse,
  multiply,
  normalize,
  rotateVector,
} from "../rotation/quaternion";
import { add, cross, scale, subtract } from "../vectors/vector3";
import type { IFramePlace } from "./IFramePlace";
import type { IRuledFrame } from "./IRuledFrame";
import { relayFrames } from "./relayFrames";

/**
 * Carry a frame rigidly as a carrier moves from `from` to `to`, which bears it.
 *
 * With `delta = to.rotation * inverse(from.rotation)` and `arm = carried.position - from.position`
 * the frame lies at `to.position + delta * arm` and has the attitude `delta * carried.rotation`.
 *
 * @reference [R. M. Murray, Z. Li, and S. S. Sastry, A Mathematical Introduction to Robotic Manipulation (CRC Press, 1994), Ch. 2.2-2.4]: rigid-body SE(3) frame transport and spatial velocity Jacobian.
 */
export function placeCarried(
  carried: IFramePlace,
  from: IFramePlace,
  to: IFramePlace,
): IRuledFrame {
  const delta: IAutoMovieQuaternion = normalize(
    multiply(to.at.rotation, inverse(from.at.rotation)),
  );
  const arm: IAutoMovieVector3 = subtract(
    carried.at.position,
    from.at.position,
  );
  const turned: IAutoMovieVector3 = rotateVector(delta, arm);
  const value: IFramePlace = relayFrames(
    {
      position: add(to.at.position, turned),
      rotation: normalize(multiply(delta, carried.at.rotation)),
    },
    [
      {
        of: carried,
        rule: ({ linear, angular }) => ({
          linear: rotateVector(delta, linear),
          angular: rotateVector(delta, angular),
        }),
      },
      {
        of: from,
        rule: ({ linear, angular }) => ({
          linear: scale(
            rotateVector(delta, add(linear, cross(angular, arm))),
            -1,
          ),
          angular: scale(rotateVector(delta, angular), -1),
        }),
      },
      {
        of: to,
        rule: ({ linear, angular }) => ({
          linear: add(linear, cross(angular, turned)),
          angular,
        }),
      },
    ],
  );
  return { value, shares: [0, 0, 1], doubt: null };
}
