import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import { heightEquineStanceArchetype } from "./heightEquineStanceArchetype";

/**
 * A bar's start frame, the origin its rig link uses: the part's centred frame
 * moved back by half its length along its own `+Y`.
 * @param part The bar.
 * @returns Its start frame, in the part's parent space.
 * @throws {Error} For a part without a transform, or not a capsule or cylinder bar.
 */
export function frameEquineStanceArchetype(
  part: IAutoMovieModelPart,
): IAutoMovieTransform {
  const transform: IAutoMovieTransform | null = part.transform;
  if (transform === null)
    throw new Error(`equine part ${part.id} has no transform`);
  return {
    ...transform,
    translation: AutoMovieCoreVector3.subtract(
      transform.translation,
      AutoMovieCoreQuaternion.rotateVector(transform.rotation, {
        x: 0,
        y: heightEquineStanceArchetype(part) / 2,
        z: 0,
      }),
    ),
  };
}
