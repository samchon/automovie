import type {
  IAutoMovieActorWorldFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLocalPoint } from "../../internal/rigid-transforms/rigidTransform/prepareLocalPoint";

/** Prepare a reader of world points in an actor's rigid model frame. */
export function prepareActorPointInModelSpace(
  frame: IAutoMovieActorWorldFrame,
): (world: IAutoMovieVector3) => IAutoMovieVector3 {
  return prepareLocalPoint(frame);
}
