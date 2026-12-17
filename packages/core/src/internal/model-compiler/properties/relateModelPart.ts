import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { inverse } from "../../rigid-transforms/rigidTransform/inverse";
import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import type { IModelContext } from "../IModelContext";
import { readModelPart, type IModelPartReading } from "../readModelPart";

/** A part's shapes with their frames in a site's. */
export type IModelRelated = Pick<IModelPartReading, "solids" | "drawn">;

/**
 * Read a placed part's shapes in a site's frame.
 *
 * @param site The site's frame in the model.
 * @throws {Error} If no part or cell has the name.
 */
export function relateModelPart(
  context: IModelContext,
  name: string,
  site: IAutoMovieRigidTransform,
): IModelRelated {
  const part: IModelPartReading = readModelPart(context, name);
  const compose: (local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    prepareCompose(
      prepareCompose(inverse(site))(
        prepareCompose(part.member.frame!)(part.frame),
      ),
    );
  return {
    solids: part.solids.map(([solid, frame]) => [solid, compose(frame)]),
    drawn: part.drawn.map(([geometry, frame]) => [geometry, compose(frame)]),
  };
}
