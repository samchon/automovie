import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { chooseGroupDrawings } from "../profile-loft/chooseGroupDrawings";
import type { IDetailForm } from "./IDetailForm";
import { dressHasForm } from "./dressHasForm";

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
  detail: AutoMovieArchetypeDetail.TMode | undefined,
  rows: readonly IDetailForm.Row[],
  /** Forms for parts of any other shape. */
  stated: () => readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D>[] = () => [],
): IAutoMovieModelDeclaration<Id, D> {
  if (detail !== "high") return model;
  const soft: ReadonlySet<string> = new Set(
    [...(model.bends ?? []), ...(model.formings ?? [])].map(({ part }) => part),
  );
  const finish = <T extends string>(
    parts: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, T>[],
  ) => parts.flatMap((part): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, T>[] => {
    const { id, when, enabled, shape } = part;
    if (part.envelope || part.opacity === 0 || part.yields || soft.has(id)) return [];
    const row = rows.find(([name, dress, shapes]) =>
      name.test(id) && (shapes === "any" || suits(dress, shape.type)));
    return row ? [{
      part: id,
      form: row[1],
      ...(when === undefined ? {} : { when }),
      ...(enabled === undefined ? {} : { enabled }),
    }] : [];
  });
  const dressed = AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: [...finish<D>(model.parts), ...stated()],
  });
  if (!dressed.groups) return dressed;
  return {
    ...dressed,
    groups: chooseGroupDrawings(dressed.groups, ({ parts, drawings }) => [
      ...finish<D | IAutoMovieCountedGroup.Index>(parts ?? []), ...(drawings ?? []),
    ]),
  };
}

/** Whether a dress is one for a shape: it works a cut outline, follows a wall or fills a cell. */
function suits(dress: IDetailForm.Dress, shape: string): boolean {
  if (dressHasForm(dress, ({ type }) => type === "edge"))
    return shape === "extrusion";
  return FILLED.has(shape)
    || (WALLED.has(shape) &&
      dressHasForm(dress, (form) => form.type === "turned" && form.wall === true));
}
