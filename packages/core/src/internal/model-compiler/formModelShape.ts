import type {
  IAutoMovieModelShape,
  IAutoMovieModelShapeStrut,
} from "@automovie/interface";

import type { IModelForm } from "./IModelForm";
import type { IModelSolid } from "./IModelSolid";
import { createModelCell } from "./shapes/createModelCell";
import { createModelPrimitive } from "./shapes/createModelPrimitive";
import { formModelExtrusion } from "./shapes/formModelExtrusion";
import { formModelLoft } from "./shapes/formModelLoft";
import { formModelPath } from "./shapes/formModelPath";
import { formModelRevolution } from "./shapes/formModelRevolution";
import { formModelRound } from "./shapes/formModelRound";
import { formModelSweep } from "./shapes/formModelSweep";
import { formModelTube } from "./shapes/formModelTube";

/** A shape whose form depends on nothing but itself. */
export type ModelOwnShape = Exclude<
  IAutoMovieModelShape,
  IAutoMovieModelShapeStrut | { type: "skin" | "assembly" }
>;

/**
 * Call the service of a shape that depends on nothing but itself.
 *
 * @throws {Error} If the shape bounds no volume or its input is invalid; the
 *   message completes a sentence about the part.
 */
export function formModelShape(shape: ModelOwnShape): IModelForm {
  switch (shape.type) {
    case "path":
      return solid(formModelPath(shape));
    case "convex":
      return solid([createModelCell(shape.points)]);
    case "extrusion":
      return solid(formModelExtrusion(shape));
    case "loft":
      return solid(formModelLoft(shape));
    case "tube":
      return solid(formModelTube(shape));
    case "ring":
      return solid(formModelRound(shape, [shape.profile], false));
    case "revolution":
      return formModelRevolution(shape);
    case "sweep":
      return formModelSweep(shape);
    default:
      return solid([createModelPrimitive(shape)]);
  }
}

function solid(solids: readonly IModelSolid[]): IModelForm {
  return { solids, drawn: null, surface: null, nested: null };
}
