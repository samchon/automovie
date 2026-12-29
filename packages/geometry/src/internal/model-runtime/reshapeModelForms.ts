import type { IAutoMovieModelForming, IAutoMovieModelShape } from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import type { ModelIssues } from "./ModelIssues";
import { formedEmptyTube } from "./formedEmptyTube";
import { formedExtrusion } from "./formedExtrusion";
import { formedForms } from "./formedForms";
import { formingTarget } from "./formingTarget";
import { matchFormingShape } from "./matchFormingShape";

type Path = readonly (string | number)[];

/** Give each row a drawing with points corresponding to those of the rest shape. */
export function reshapeModelForms(
  forming: IAutoMovieModelForming,
  own: IAutoMovieModelShape,
  forms: readonly IModelForm[],
  path: Path,
  issues: ModelIssues,
  resolve: (shape: IAutoMovieModelShape) => IAutoMovieModelShape,
  build: (shape: IAutoMovieModelShape, path: Path) => readonly IModelForm[],
): readonly IModelForm[] {
  const matched = new Map<IAutoMovieModelShape, IAutoMovieModelShape>();
  const resolved: {
    readonly row: number;
    readonly name: string;
    readonly shape: IAutoMovieModelShape;
  }[] = forming.rows.flatMap(({ shape }, k) => {
    if (!shape) return [];
    const at: Path = [...path, "rows", k, "shape"];
    if (shape.type !== own.type) {
      issues.tell("model.assembly", "conflict", at, "A row must keep the rest shape's type.", shape.type);
      return [];
    }
    const next = matched.get(shape) ?? issues.attempt("model.assembly", at, () =>
      matchFormingShape(resolve(shape), own),
    );
    if (next) matched.set(shape, next);
    return next
      ? [{ row: k, name: formingTarget(forming.id, k), shape: next }]
      : [];
  });
  if (!forms.length) return forms;
  const byName = new Map(resolved.map(({ name, row }) => [name, row]));
  const tell = (name: string, reason: string): void =>
    issues.tell(
      "model.assembly",
      "unsupported",
      [...path, "rows", byName.get(name)!, "shape"],
      reason,
      name,
    );
  if (own.type === "extrusion" && !own.course && own.depth !== undefined) {
    const extruded: readonly IModelForm[] | null = formedExtrusion(
      own,
      forms,
      resolved,
      forming.rows.length,
      (row, run) =>
        issues.attempt(
          "model.assembly",
          [...path, "rows", row, "shape"],
          run,
        ),
      tell,
    );
    if (extruded !== null) return extruded;
  }
  const shapes = resolved.flatMap(({ row, name, shape }) => {
    const at: Path = [...path, "rows", row, "shape"];
    if (own.type === "tube" && shape.type === "tube") {
      const emptyTube = formedEmptyTube(own, forms, shape);
      if (emptyTube !== null) return [{ name, forms: emptyTube }];
    }
    const other = issues.attempt("model.assembly", at, () =>
      build(shape, at),
    );
    return other ? [{ name, forms: other }] : [];
  });
  return formedForms(forms, shapes, tell);
}
