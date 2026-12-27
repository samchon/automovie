import type { IAutoMovieTransform } from "@automovie/interface";

import { multiply } from "../rotation/quaternion";
import { dot, scale, subtract } from "../vectors/vector3";
import type { IModelMirror } from "./IModelMirror";

/**
 * The image of a frame across a plane, in which a vector of the frame has its image with the
 * component along `across` negated.
 *
 * With pure quaternions the reflection of `v` in the plane of the unit normal `n` is `n v n`.
 * The reflection of a turn `q` between that plane and the one across the unit axis `e` is
 * then the turn by `n q e`, whose sign is chosen so that a frame parallel to the plane stays
 * unturned.
 */
export function mirrorFrame(
  frame: IAutoMovieTransform,
  { point, normal }: Pick<IModelMirror, "normal" | "point">,
  across: "x" | "y" | "z",
): IAutoMovieTransform {
  const { x, y, z, w } = multiply(
    multiply({ ...normal, w: 0 }, frame.rotation),
    { x: 0, y: 0, z: 0, w: 0, [across]: 1 },
  );
  return {
    ...frame,
    translation: subtract(
      frame.translation,
      scale(normal, 2 * dot(subtract(frame.translation, point), normal)),
    ),
    rotation: { x: 0 - x, y: 0 - y, z: 0 - z, w: 0 - w },
  };
}
