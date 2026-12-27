import type {
  IAutoMoviePartFrame,
  IAutoMovieTransform,
} from "@automovie/interface";

/**
 * Convert a rigid transform into a public tuple-encoded part frame.
 */
export function transformToPartFrame(
  transform: IAutoMovieTransform,
): IAutoMoviePartFrame {
  const { translation, rotation }: IAutoMovieTransform = transform;
  return {
    xyz: [translation.x, translation.y, translation.z],
    xyzw: [rotation.x, rotation.y, rotation.z, rotation.w],
  };
}
