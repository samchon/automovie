import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { multiply, normalize, rotateVector } from "../rotation/quaternion";
import { add, cross } from "../vectors/vector3";
import type { IFramePlace } from "./IFramePlace";
import { relayFrames } from "./relayFrames";

/** Fix a frame to another one, at a place that is given in the axes of that one. */
export function fixFrame(
  of: IFramePlace,
  { position, rotation }: IAutoMovieRigidTransform,
): IFramePlace {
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
