import type {
  IAutoMovieModelPart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { MODEL_ORIGIN } from "../MODEL_ORIGIN";

/** A part's frame in the model; the model's own when it states none. */
export function frameOfPart({
  transform,
}: IAutoMovieModelPart): IAutoMovieRigidTransform {
  return transform === null
    ? MODEL_ORIGIN
    : { position: transform.translation, rotation: transform.rotation };
}
