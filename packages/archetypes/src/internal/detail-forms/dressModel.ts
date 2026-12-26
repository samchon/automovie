import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import type { IDetailForm } from "./IDetailForm";

/** Shapes that fill one straight cell or one round wall. */
const FILLED: ReadonlySet<string> = new Set(["box", "cylinder", "sphere", "ellipsoid", "tube", "plate", "strut"]);

/** Whether a dress works the edge of a cut outline rather than filling a cell. */
function isEdged({ bodies }: IDetailForm.Dress): boolean {
  return bodies.some(({ form }) => form.type === "edge" || (form.type === "finish" && isEdged(form)));
}

/**
 * The model as it is, or with a form for every part that a row names in high detail. The first
 * row that names a part and suits its shape draws it.
 *
 * A part that yields, bends or changes its form, that is only an envelope or that shows
 * nothing keeps the surface it has.
 */
export function dressModel<Id extends string, D extends string>(
  model: IAutoMovieModelDeclaration<Id, D>,
  detail: Detail.TMode | undefined,
  rows: readonly IDetailForm.Row[],
  /** Forms for parts of any other shape. */
  stated: () => readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D>[] = () => [],
): IAutoMovieModelDeclaration<Id, D> {
  if (detail !== "high") return model;
  const soft: ReadonlySet<string> = new Set(
    [...(model.bends ?? []), ...(model.formings ?? [])].map(({ part }) => part));
  return Detail.apply(model, {
    detail,
    drawings: [
      ...model.parts.flatMap(({ id, when, shape, ...part }): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D>[] => {
        if (part.envelope || part.opacity === 0 || part.yields || soft.has(id)) return [];
        const row = rows.find(([name, dress]) =>
          name.test(id) && (isEdged(dress) ? shape.type === "extrusion" : FILLED.has(shape.type)));
        return row ? [{ part: id, form: row[1], ...(when === undefined ? {} : { when }) }] : [];
      }),
      ...stated(),
    ],
  });
}
