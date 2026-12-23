import type {
  IAutoMovieTrack,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { composeLocalTransform } from "./composeLocalTransform";

/**
 * Takes every position of a track from the space below a transform to the one above.
 *
 * A cubic-spline triplet is in-tangent, value, out-tangent. A tangent is a
 * velocity, which the position of the transform does not move.
 */
export function moveTranslationValues(
  { values, interpolation }: Pick<IAutoMovieTrack, "values" | "interpolation">,
  above: IAutoMovieTransform,
): number[] {
  const still: IAutoMovieTransform = {
    ...above,
    translation: { x: 0, y: 0, z: 0 },
  };
  const moved: number[] = [];
  for (let at: number = 0; at < values.length; at += 3) {
    const velocity: boolean =
      interpolation === "cubicspline" && (at / 3) % 3 !== 1;
    const { x, y, z }: IAutoMovieVector3 = composeLocalTransform(
      velocity ? still : above,
      {
        translation: {
          x: values[at]!,
          y: values[at + 1]!,
          z: values[at + 2]!,
        },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    ).translation;
    moved.push(x, y, z);
  }
  return moved;
}
