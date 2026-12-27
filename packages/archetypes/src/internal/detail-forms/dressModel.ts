import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import type { IDetailForm } from "./IDetailForm";

/** Shapes that fill one straight cell or one round wall. */
const FILLED: ReadonlySet<string> = new Set([
  "box",
  "cylinder",
  "sphere",
  "ellipsoid",
  "tube",
  "plate",
  "strut",
]);

/** Shapes that a dress told in their own wall follows. */
const WALLED: ReadonlySet<string> = new Set(["tube", "dome", "loft"]);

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
    [...(model.bends ?? []), ...(model.formings ?? [])].map(({ part }) => part),
  );
  return Detail.apply(model, {
    detail,
    drawings: [
      ...model.parts.flatMap((
        part,
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D>[] => {
        const { id, when, shape } = part;
        if (part.envelope || part.opacity === 0 || part.yields || soft.has(id))
          return [];
        const row = rows.find(([name, dress, shapes]) =>
          name.test(id) && (shapes === "any" || suits(dress, shape.type)));
        return row ? [{ part: id, form: row[1], ...(when === undefined ? {} : { when }) }] : [];
      }),
      ...stated(),
    ],
  });
}

type Form = IDetailForm.Dress["bodies"][number]["form"];

function hasForm(
  { bodies }: IDetailForm.Dress,
  is: (form: Form) => boolean,
): boolean {
  return bodies.some(
    ({ form }) => is(form) || (form.type === "finish" && hasForm(form, is)),
  );
}

/** Whether a dress is one for a shape: it works a cut outline, follows a wall or fills a cell. */
function suits(dress: IDetailForm.Dress, shape: string): boolean {
  if (hasForm(dress, ({ type }) => type === "edge"))
    return shape ===
    "extrusion";
  return FILLED.has(shape)
    || (WALLED.has(shape) &&
      hasForm(dress, (form) => form.type === "turned" && form.wall === true));
}
