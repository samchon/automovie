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
  const isHalfTurnY: boolean =
    above.translation.x === 0 &&
    above.translation.y === 0 &&
    above.translation.z === 0 &&
    above.rotation.x === 0 &&
    above.rotation.y === 1 &&
    above.rotation.z === 0 &&
    above.rotation.w === 0 &&
    above.scale.x === 1 &&
    above.scale.y === 1 &&
    above.scale.z === 1;
  if (isHalfTurnY) {
    const moved: number[] = new Array<number>(values.length);
    for (let at: number = 0; at < values.length; at += 3) {
      moved[at] = 0 - values[at]!;
      moved[at + 1] = 0 + values[at + 1]!;
      moved[at + 2] = 0 - values[at + 2]!;
    }
    return moved;
  }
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
