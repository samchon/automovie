import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieGeometryPartLaws } from "../../model/AutoMovieGeometryPartLaws";
import { holdsChoice } from "../family/holdsChoice";
import type { IModelField } from "../model-fields/IModelField";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { bindPartPayload } from "../part-model/bindPartPayload";
import { evaluatePartExpression } from "../part-model/evaluatePartExpression";

/** Reject an inactive law before walking its symbolic payload. */
export function bindLawNode<T>(
  node: IAutoMovieModelDeclaration.INode<T, string>,
  field: IModelField,
  scope: Pick<AutoMovieGeometryPartLaws.IScope, "values" | "units" | "choices">,
  path: readonly (string | number)[],
  issues: ModelIssues,
): T | undefined {
  if (!holdsChoice(scope.choices, node.when, ({ finding }) =>
    issues.errors.push(finding("model.bind", path)))) return undefined;
  if (node.enabled !== undefined) {
    const enabled = issues.attempt("model.bind", [...path, "enabled"], () =>
      evaluatePartExpression(node.enabled!, scope.values, scope.units, ""));
    if (enabled !== 1) {
      if (enabled !== undefined && enabled !== 0)
        issues.tell("model.bind", "range", [...path, "enabled"], "A law condition must give zero or one.", enabled);
      return undefined;
    }
  }
  const { when: _when, enabled: _enabled, location: _location, ...payload } = node;
  return issues.attempt("model.bind", path, () =>
    bindPartPayload<T>(payload as IAutoMovieModelDeclaration.IBind<T, string>, scope.values, scope.units, {}, undefined, field));
}
