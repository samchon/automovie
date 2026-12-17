import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelContext } from "../IModelContext";
import type { IModelSolid } from "../IModelSolid";
import { readModelPart, type IModelPartReading } from "../readModelPart";

/** A named part in the model. */
export interface IModelPlacement {
  /** Its frame. */
  readonly frame: IAutoMovieRigidTransform;

  /** Its solids, each with its frame. */
  readonly solids: readonly (readonly [
    IModelSolid,
    IAutoMovieRigidTransform,
  ])[];
}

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
