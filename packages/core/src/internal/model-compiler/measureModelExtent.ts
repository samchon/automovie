import type { IModelBounds } from "./IModelBounds";
import type { IModelContext } from "./IModelContext";
import { MODEL_ORIGIN } from "./MODEL_ORIGIN";
import type { IModelRelated } from "./properties/IModelRelated";
import { relateModelPart } from "./properties/relateModelPart";
import { measureModelBounds } from "./shapes/measureModelBounds";

/**
 * The bounds of every placed part and line in the model's axes.
 *
 * @throws {Error} If no part has a shape.
 */
export function measureModelExtent(context: IModelContext): IModelBounds {
  const parts: IModelRelated[] = [...context.members.keys()].map(
    (id: string): IModelRelated => relateModelPart(context, id, MODEL_ORIGIN),
  );
  const bounds: IModelBounds | null = measureModelBounds({
    solids: parts.flatMap(({ solids }) => solids),
    drawn: parts.flatMap(({ drawn }) => drawn),
  });
  if (bounds === null) throw new Error("the model has no shape to measure");
  return bounds;
}
