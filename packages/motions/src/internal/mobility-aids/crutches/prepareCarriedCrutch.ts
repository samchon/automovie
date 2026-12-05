import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { UP } from "./UP";

/**
 * Read a crutch frame during a carried transition.
 *
 * Use a minimum-jerk blend and lift the crutch highest halfway through.
 */
export function prepareCarriedCrutch(
  from: IAutoMovieRigidTransform,
  to: IAutoMovieRigidTransform,
): (ratio: number) => IAutoMovieRigidTransform {
  const position: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from.position, to.position);
  const rotation: (ratio: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(from.rotation, to.rotation);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (ratio: number): IAutoMovieRigidTransform => {
    const s: number = Math.min(1, Math.max(0, ratio));
    const blend: number = share(s);
    return {
      position: AutoMovieEngineVector3.add(
        position(blend),
        AutoMovieEngineVector3.scale(
          UP,
          LIFT * share(2 * Math.min(s, 1 - s)),
        ),
      ),
      rotation: rotation(blend),
    };
  };
}

/**
 * How high a carried crutch's tip lifts as it is moved, metres (provisional, as
 * the crutch walk's).
 */
const LIFT: number = 0.04;
