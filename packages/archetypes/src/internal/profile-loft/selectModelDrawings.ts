import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";

export function selectModelDrawings<Id extends string, Dimension extends string>(
  model: IAutoMovieModelDeclaration<Id, Dimension>,
  options: AutoMovieArchetypeDetail.ISelection<Dimension>,
): IAutoMovieModelDeclaration<Id, Dimension> {
  if (options.detail === "high" && options.drawings.length)
    return { ...model, drawings: options.drawings };
  if (model.drawings === undefined) return model;
  const { drawings: _drawings, ...original } = model;
  return original;
}
