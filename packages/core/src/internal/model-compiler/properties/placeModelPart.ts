import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelContext } from "../IModelContext";
import type { IModelPartReading } from "../IModelPartReading";
import { readModelPart } from "../readModelPart";
import type { IModelPlacement } from "./IModelPlacement";

/**
 * Read a placed part's solids in the model.
 *
 * @throws {Error} If nothing has the name or the part is not placed yet.
 */
export function placeModelPart(
  context: IModelContext,
  name: string,
): IModelPlacement {
  const part: IModelPartReading = readModelPart(context, name);
  if (part.member.frame === null)
    throw new Error(
      `a point of "${name}" found in the model asks how it lies, which its connection is computing`,
    );
  const frame: IAutoMovieRigidTransform = prepareCompose(part.member.frame)(
    part.frame,
  );
  const compose: (local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    prepareCompose(frame);
  return {
    frame,
    solids: part.solids.map(([solid, local]) => [solid, compose(local)]),
  };
}
