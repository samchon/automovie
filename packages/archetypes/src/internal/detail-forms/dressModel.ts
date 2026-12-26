import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import type { IDetailForm } from "./IDetailForm";
import { detailCell } from "./detailCell";

/**
 * The model as it is, or with a form for every part that a row names in high detail.
 *
 * A part that yields, bends or changes its form, that is only an envelope or that shows
 * nothing keeps the surface it has.
 */
export function dressModel<Id extends string, D extends string>(
  model: IAutoMovieModelDeclaration<Id, D>,
  detail: Detail.TMode | undefined,
  rows: readonly IDetailForm.Row[],
  /** Forms for parts that are more than one straight cell. */
  stated: () => readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D>[] = () => [],
): IAutoMovieModelDeclaration<Id, D> {
  if (detail !== "high") return model;
  const soft: ReadonlySet<string> = new Set(
    [...(model.bends ?? []), ...(model.formings ?? [])].map(({ part }) => part));
  const forms: Map<string, IDetailForm.Form<D>> = new Map();
  return Detail.apply(model, {
    detail,
    drawings: [
      ...model.parts.flatMap((part): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D>[] => {
        const { id, when } = part;
        if (part.envelope || part.opacity === 0 || part.yields || soft.has(id)) return [];
        const row = rows.find(([name]) => name.test(id));
        const cell = row && detailCell<D>(part);
        if (!cell) return [];
        // Equal parts share one surface.
        const key: string = `${rows.indexOf(row)} ${JSON.stringify(cell)}`;
        const form = forms.get(key) ?? row[1](cell);
        forms.set(key, form);
        return [{ part: id, form, ...(when === undefined ? {} : { when }) }];
      }),
      ...stated(),
    ],
  });
}
