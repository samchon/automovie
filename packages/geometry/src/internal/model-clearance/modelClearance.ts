import type {
  IAutoMovieModelConnection,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { modelPartForms } from "../model-runtime/modelPartForms";
import { modelPartName } from "../model-runtime/modelPartName";
import type { IClearanceSolid } from "./IClearanceSolid";
import { clearanceShift } from "./clearanceShift";
import { placementSolids } from "./placementSolids";

/** How far some parts of a model move until they keep the gap from others of it. */
export function modelClearance(
  moving: readonly IModelPlacement[], clear: IAutoMovieModelConnection.IClear,
  place: (id: string) => IModelPlacement,
): IAutoMovieVector3 {
  const names: Set<string> = new Set(moving.map(({ element }) => element.id));
  const obstacles: IClearanceSolid[] = clear.parts.flatMap((part) => {
    const id: string = modelPartName(part)!;
    if (names.has(id))
      throw new RangeError(`Moving part ${id} cannot support its own clearance`);
    const item: IModelPlacement = place(id);
    return placementSolids(item, item.frame, modelPartForms(item, part),
      typeof part === "string" ? part : JSON.stringify(part));
  });
  return clearanceShift(
    moving.map((item) => ({
      id: item.element.id,
      origin: item.frame.translation,
      solids: placementSolids(item, item.frame, item.forms, item.element.id),
    })),
    obstacles,
    clear,
    clear.parts,
  );
}
