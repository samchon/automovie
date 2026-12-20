import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSection,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import type { ICutInput } from "./ICutInput";

// GarmentCode d44962997902 pygarment/garmentcode/params.py:11–54.
// Dependents see earlier figures only. An unresolved figure invalidates
// its readers without hiding failures in other branches of the draft.
export function evaluateFigures({ garment, sections }: ICutInput): IAutoMovieResult<
  Map<string, number>, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null
> {
  const values: Map<string, number> = new Map();
  let unavailable: number = 0;
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  for (const [i, figure] of (garment.figures ?? []).entries()) {
    if (!figure.id.length || values.has(figure.id)) {
      errors.push(familyFinding("garment.figures", "duplicate", ["figures", i, "id"],
        figure.id, "A figure needs its own name.", "Give this figure a unique nonempty identifier."));
      continue;
    }
    const value: number = evaluate(figure.value, ["figures", i, "value"]);
    values.set(figure.id, value);
  }
  return errors.length ? { success: false, value: null, errors } : { success: true, value: values };

  function evaluate(
    expression: IAutoMovieGarmentDeclaration.Formula,
    path: (string | number)[],
  ): number {
    const before: number = errors.length + unavailable;
    const result: number = termValue(expression, path);
    if (before === errors.length + unavailable && !Number.isFinite(result))
      errors.push(familyFinding("garment.figures", "range", path, null,
        "The formula has no representable result.", "Use finite inputs and resolve conflicting minimum values."));
    return result;
  }

  function termValue(
    expression: IAutoMovieGarmentDeclaration.Formula,
    path: (string | number)[],
  ): number {
    if (typeof expression === "number") return expression;
    if (typeof expression === "string") {
      const value: number | undefined = values.get(expression);
      if (value !== undefined) {
        if (!Number.isFinite(value)) ++unavailable;
        return value;
      }
      errors.push(familyFinding("garment.figures", "reference", path, expression,
        "The referenced figure is unavailable.", "Declare the figure before this use."));
      return NaN;
    }
    switch (expression.type) {
      case "section":
      case "section-height": {
        const section: IAutoMovieGarmentSection | undefined =
          Object.hasOwn(sections, expression.section) ? sections[expression.section] : undefined;
        if (section) return expression.type === "section-height" ? section.center.y : section[expression.arc];
        errors.push(familyFinding("garment.figures", "reference", [...path, "section"], expression.section,
          "The dressing has no such measured section.", "Select a dressing with this section."));
        return NaN;
      }
      case "tan": {
        const angle: number = evaluate(expression.degrees, [...path, "degrees"]) % 180;
        return Math.abs(angle) === 90 ? NaN : Math.tan(angle * Math.PI / 180);
      }
      case "leastBy": {
        let least: number = Infinity;
        let answer: number = NaN;
        for (const [i, choice] of expression.values.entries()) {
          const by: number = evaluate(choice.by, [...path, "values", i, "by"]);
          const value: number = evaluate(choice.value, [...path, "values", i, "value"]);
          if (by < least) {
            least = by;
            answer = value;
          } else if (by === least && value !== answer) answer = NaN;
        }
        return answer;
      }
      case "least":
      case "most":
      case "product":
      case "sum": {
        let result: number = NaN;
        for (const [i, term] of expression.values.entries()) {
          const value: number = evaluate(term, [...path, "values", i]);
          if (!i) result = value;
          else if (expression.type === "sum") result += value;
          else if (expression.type === "product") result *= value;
          else if (expression.type === "least") result = Math.min(result, value);
          else result = Math.max(result, value);
        }
        return result;
      }
    }
  }
}
