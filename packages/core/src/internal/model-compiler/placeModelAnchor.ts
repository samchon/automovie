import type {
  IAutoMovieModelAnchor,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelContext } from "./IModelContext";
import type { IModelLocation } from "./IModelLocation";
import { locateModelAnchor } from "./locateModelAnchor";

/** An anchor's frame in the model, once its part is placed. */
export function placeModelAnchor(
  context: IModelContext,
  anchor: IAutoMovieModelAnchor,
): IAutoMovieRigidTransform {
  const { member, frame }: IModelLocation = locateModelAnchor(context, anchor);
  return member === null ? frame : prepareCompose(member.frame!)(frame);
}
