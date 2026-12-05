import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3, IAutoMovieQuaternion, IAutoMoviePose } from "@automovie/interface";

/**
 * Prepare to move a pose of a stride to the origin facing +Z with the travel
 * taken out.
 * Parameter origin: The stride's first root, world metres.
 * Parameter back: The turn that takes the stride's heading to +Z.
 * Parameter stride: The stride's travel, metres.
 * Returns: The pose moved, by its share of the stride and the pose.
 */
export function prepareTravelled(
  origin: IAutoMovieVector3,
  back: IAutoMovieQuaternion,
  stride: number,
): (ratio: number, pose: IAutoMoviePose) => IAutoMoviePose {
  return (ratio: number, pose: IAutoMoviePose): IAutoMoviePose => {
    if (pose.root === null) return pose;
    const moved: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      back,
      {
        x: pose.root.translation.x - origin.x,
        y: pose.root.translation.y,
        z: pose.root.translation.z - origin.z,
      },
    );
    return {
      ...pose,
      root: {
        ...pose.root,
        translation: { x: moved.x, y: moved.y, z: moved.z - ratio * stride },
        rotation: AutoMovieEngineQuaternion.multiply(back, pose.root.rotation),
      },
    };
  };
}
