import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A foot's place reflected across the vertical plane through a centre that
 * contains the facing: the ankle mirrored, and the rotation reflected, its
 * axis's part along the plane's normal kept and the rest reversed.
 */
export function mirrorHumanPlacement(
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  centre: IAutoMovieVector3,
  facing: IAutoMovieVector3,
): IAutoMovieMotionHumanFoot.IPlacement {
  const normal: IAutoMovieVector3 = { x: facing.z, y: 0, z: -facing.x };
  const across: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(foot.ankle, centre),
    normal,
  );
  const along: number =
    foot.rotation.x * normal.x +
    foot.rotation.y * normal.y +
    foot.rotation.z * normal.z;
  return {
    ankle: AutoMovieEngineVector3.subtract(
      foot.ankle,
      AutoMovieEngineVector3.scale(normal, 2 * across),
    ),
    rotation: AutoMovieEngineQuaternion.normalize({
      x: -foot.rotation.x + 2 * along * normal.x,
      y: -foot.rotation.y + 2 * along * normal.y,
      z: -foot.rotation.z + 2 * along * normal.z,
      w: foot.rotation.w,
    }),
  };
}
