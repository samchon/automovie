import {
  type AutoMovieGeometryFrameRuleOperations as Rule,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { relayFramePlaces } from "./relayFramePlaces";

/**
 * Carry a frame rigidly as a carrier moves from `from` to `to`.
 *
 * With `delta = to.rotation * inverse(from.rotation)` and `arm = frame.position - from.position`:
 * `position = to.position + delta * arm` and `rotation = delta * frame.rotation`.
 *
 * @reference [R. M. Murray, Z. Li, and S. S. Sastry, A Mathematical Introduction to Robotic Manipulation (CRC Press, 1994), Ch. 2.2-2.4]: rigid-body SE(3) frame transport and spatial velocity Jacobian.
 */
export function placeCarried(
  carried: Rule.IFramePlace,
  from: Rule.IFramePlace,
  to: Rule.IFramePlace,
): Rule.IFramePlace {
  const delta: IAutoMovieQuaternion = Q.normalize(
    Q.multiply(to.at.rotation, Q.inverse(from.at.rotation)),
  );
  const arm: IAutoMovieVector3 = V.subtract(
    carried.at.position,
    from.at.position,
  );
  const turned: IAutoMovieVector3 = Q.rotateVector(delta, arm);
  return relayFramePlaces(
    {
      position: V.add(to.at.position, turned),
      rotation: Q.normalize(Q.multiply(delta, carried.at.rotation)),
    },
    [
      {
        of: carried,
        rule: ({ linear, angular }) => ({
          linear: Q.rotateVector(delta, linear),
          angular: Q.rotateVector(delta, angular),
        }),
      },
      {
        of: from,
        rule: ({ linear, angular }) => ({
          linear: V.scale(
            Q.rotateVector(delta, V.add(linear, V.cross(angular, arm))),
            -1,
          ),
          angular: V.scale(Q.rotateVector(delta, angular), -1),
        }),
      },
      {
        of: to,
        rule: ({ linear, angular }) => ({
          linear: V.add(linear, V.cross(angular, turned)),
          angular,
        }),
      },
    ],
  );
}
