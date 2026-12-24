import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFramePlace } from "./IFramePlace";
import { relayFrames } from "./relayFrames";

/** Fix a frame to another one, at a place that is given in the axes of that one. */
export function fixFrame(
  of: IFramePlace,
  { position, rotation }: IAutoMovieRigidTransform,
): IFramePlace {
  const { rotateVector, multiply, normalize } = AutoMovieGeometryQuaternion;
  const { add, cross } = AutoMovieGeometryVector3;
  const arm: IAutoMovieVector3 = rotateVector(of.at.rotation, position);
  return relayFrames(
    {
      position: add(of.at.position, arm),
      rotation: normalize(multiply(of.at.rotation, rotation)),
    },
    [
      {
        of,
        rule: ({ linear, angular }) => ({
          linear: add(linear, cross(angular, arm)),
          angular,
        }),
      },
    ],
  );
}
