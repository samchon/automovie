import type { IAutoMovieModelFriction, IAutoMovieModelProducts } from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { MODEL_FRICTION_FIELD } from "../model-fields/MODEL_FRICTION_FIELD";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { checkFriction } from "../model-runtime/checkFriction";
import { bindPartPayload } from "../part-model/bindPartPayload";
import { projectPartRows } from "./projectPartRows";

export function partFrictions(
  compiled: IAutoMovieGeometryPartCompiled,
  issues: ModelIssues,
): IAutoMovieModelProducts["frictions"] {
  return projectPartRows(compiled, "frictions", issues, (entries, name, scope, path) => {
    const pairs = entries[name]!;
    const kept: IAutoMovieModelFriction[] = [];
    const indices: number[] = [];
    const first = issues.errors.length;
    for (const [i, row] of pairs.entries()) {
      const pair = issues.attempt("model.friction", [...path, i], () =>
        bindPartPayload<IAutoMovieModelFriction>(row, scope.values, scope.units, {}, undefined, MODEL_FRICTION_FIELD));
      if (!pair) continue;
      if (!pair.source.trim() || !pair.against.trim() || pair.static === Infinity || pair.kinetic === Infinity) {
        issues.tell("model.friction", "range", [...path, i],
          "A measured pair needs a material, a source and representable coefficients.", pair.against);
        continue;
      }
      kept.push(pair);
      indices.push(i);
    }
    const before: number = issues.errors.length;
    const result = checkFriction(kept, path, issues);
    for (let k = before; k < issues.errors.length; k++) {
      const fault = issues.errors[k]!;
      const i = fault.segments[path.length];
      if (typeof i === "number" && indices[i] !== i)
        issues.errors[k] = { ...fault, segments: [...path, indices[i]!, ...fault.segments.slice(path.length + 1)] };
    }
    if (before > first && issues.errors.length > before) {
      const mixed = issues.errors.splice(first);
      mixed.sort((a, b) => Number(a.segments[path.length]) - Number(b.segments[path.length]));
      issues.errors.push(...mixed);
    }
    return result;
  });
}
