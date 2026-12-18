import type { IAutoMovieModelShapeRevolution } from "@automovie/interface";

import { revolveProfile } from "../../mesh-building/revolveProfile";
import type { IModelForm } from "../IModelForm";

/** A profile turned about local Y, drawn only. */
export function formModelRevolution(
  shape: IAutoMovieModelShapeRevolution,
): IModelForm {
  return {
    solids: [],
    drawn: { type: "mesh", mesh: revolveProfile(shape) },
    surface: null,
    nested: null,
  };
}
