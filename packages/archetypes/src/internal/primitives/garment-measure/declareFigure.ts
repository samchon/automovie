import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** Declare one figure from its authored formula without evaluating it. */
export function declareFigure(id: string, value: IAutoMovieGarmentDeclaration.Formula): IAutoMovieGarmentDeclaration.IFigure {
  return { id, value };
}
