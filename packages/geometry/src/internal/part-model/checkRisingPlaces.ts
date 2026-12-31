import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { IModelMeasure } from "../model-draw/IModelMeasure";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { evaluatePartExpression } from "./evaluatePartExpression";

/**
 * Tell each place of a leaf that does not lie above the one read before it.
 *
 * The finding stands at the path that the place states, which need not follow its
 * ordinal in the list. A place that cannot be read is told there and left out of the
 * comparison. Nothing is moved or sorted.
 *
 * @param scope Measures that the other fields of the leaf share under the same values.
 */
export function checkRisingPlaces(
  places: readonly IAutoMoviePartLeaf.IRisingPlace[],
  values: Readonly<Record<string, number>>,
  units: Readonly<Record<string, string>>,
  scope: { measures?: Map<object, IModelMeasure> },
  sourcePath: readonly (string | number)[],
  issues: ModelIssues,
): void {
  let below: { readonly path: string; readonly height: number } | undefined;
  for (const { path, value } of places) {
    const at: readonly (string | number)[] = [...sourcePath, ...path];
    scope.measures ??= new Map();
    const height: number | undefined = issues.attempt("model.bind", at, (): number =>
      evaluatePartExpression(value, values, units, "m", scope.measures));
    if (height === undefined) continue;
    const name: string = path.join("/");
    if (below && height <= below.height)
      issues.tell(
        "model.form",
        "range",
        at,
        `The place "${name}" at ${height} m must lie above "${below.path}" at ${below.height} m.`,
        height,
      );
    below = { path: name, height };
  }
}
