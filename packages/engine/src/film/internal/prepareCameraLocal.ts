import type {
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLocalPoint } from "../../internal/rigid-transforms/rigidTransform/prepareLocalPoint";

/** Prepare a reader of world positions in the resolved camera's frame. */
export function prepareCameraLocal(
  camera: IAutoMovieResolvedCamera,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  return prepareLocalPoint(camera);
}
