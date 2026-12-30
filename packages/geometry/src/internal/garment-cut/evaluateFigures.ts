import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSection,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { tanBinary64 } from "../binary64/binary64Operations";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { familyFinding } from "../family/familyFinding";
import type { ICutInput } from "./ICutInput";

/**
 * Read the figures of a garment in their order, each by the ones before it. One that cannot
 * be read has no value, and neither has what reads it. The others keep theirs.
 *
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode): figures that depend on others
 */
export function evaluateFigures({ garment, sections }: ICutInput): IAutoMovieResult<
  Map<string, number>, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>
> {
  const values: Map<string, number> = new Map();
  const failed: Set<string> = new Set();
  // Only a clean value has no occurrence-specific findings to repeat. It holds for the figures
  // that follow too, since a figure that it read never changes.
  const known = new Map<IAutoMovieGarmentDeclaration.Formula, number>();
  let unavailable: number = 0;
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  for (const [i, figure] of (garment.figures ?? []).entries()) {
    if (!figure.id.length || values.has(figure.id) || failed.has(figure.id)) {
      errors.push(
        familyFinding(
          "garment.figures",
          "duplicate",
          ["figures", i, "id"],
          figure.id,
          "A figure needs its own name.",
          "Give this figure a unique nonempty identifier.",
        ),
      );
      continue;
    }
    const value: number | null = evaluate(figure.value, [
      "figures",
      i,
      "value",
    ]);
    if (value === null) failed.add(figure.id);
    else values.set(figure.id, value);
  }
  return errors.length
    ? { success: false, value: values, errors }
    : { success: true, value: values };

  function evaluate(
    expression: IAutoMovieGarmentDeclaration.Formula,
    path: (string | number)[],
  ): number | null {
    if (typeof expression === "object") {
      const done = known.get(expression);
      if (done !== undefined) return done;
    }
    const before: number = errors.length + unavailable;
    const result: number | null = termValue(expression, path);
    // Own formula arithmetic can overflow binary64 or fail on singular angles/ties.
    if (result === null || overflowsBinary64(result)) {
      if (before === errors.length + unavailable)
        errors.push(familyFinding("garment.figures", "range", [...path], null,
          "The formula has no representable result.", "Use representable inputs and resolve conflicting minimum values."));
      return null;
    }
    if (
      typeof expression === "object" &&
      before === errors.length + unavailable
    )
      known.set(expression, result);
    return result;
  }

  function child(
    expression: IAutoMovieGarmentDeclaration.Formula, path: (string | number)[], ...parts: (string | number)[]
  ): number | null {
    const depth = path.length;
    path.push(...parts);
    const value = evaluate(expression, path);
    path.length = depth;
    return value;
  }

  function termValue(
    expression: IAutoMovieGarmentDeclaration.Formula,
    path: (string | number)[],
  ): number | null {
    if (typeof expression === "number") return expression;
    if (typeof expression === "string") {
      if (failed.has(expression)) {
        ++unavailable;
        return null;
      }
      const value: number | undefined = values.get(expression);
      if (value !== undefined) return value;
      errors.push(
        familyFinding(
          "garment.figures",
          "reference",
          [...path],
          expression,
          "The referenced figure is unavailable.",
          "Declare the figure before this use.",
        ),
      );
      return null;
    }
    switch (expression.type) {
      case "section":
      case "section-height": {
        const section: IAutoMovieGarmentSection | undefined =
          Object.hasOwn(sections, expression.section)
            ? sections[expression.section]
            : undefined;
        if (section)
          return expression.type === "section-height" ? section.center.y : section[expression.arc];
        errors.push(
          familyFinding(
            "garment.figures",
            "reference",
            [...path, "section"],
            expression.section,
            "The dressing has no such measured section.",
            "Select a dressing with this section.",
          ),
        );
        return null;
      }
      case "quotient": {
        const numerator: number | null = child(expression.numerator, path, "numerator");
        const denominator: number | null = child(expression.denominator, path, "denominator");
        if (denominator === 0) {
          errors.push(familyFinding("garment.figures", "range", [...path, "denominator"], denominator,
            "A ratio needs a nonzero divisor.", "Choose a nonzero denominator."));
          return null;
        }
        // evaluate checks the quotient for binary64 overflow.
        return numerator === null || denominator === null ? null : numerator / denominator;
      }
      case "tan": {
        const evaluated: number | null = child(
          expression.degrees,
          path,
          "degrees",
        );
        if (evaluated === null) return null;
        const angle: number = evaluated % 180;
        return Math.abs(angle) === 90
          ? null
          : tanBinary64(angle * Math.PI / 180);
      }
      case "leastBy": {
        let least: number = Infinity;
        let answer: number | null = null;
        let tied: boolean = false;
        let ok: boolean = true;
        for (const [i, choice] of expression.values.entries()) {
          const by: number | null = child(choice.by, path, "values", i, "by");
          const value: number | null = child(
            choice.value,
            path,
            "values",
            i,
            "value",
          );
          if (by === null || value === null) {
            ok = false;
            continue;
          }
          if (by < least) {
            least = by;
            answer = value;
            tied = false;
          } else if (by === least && value !== answer) {
            tied = true;
          }
        }
        if (ok && tied)
          errors.push(familyFinding("garment.figures", "conflict", [...path, "values"], least,
            "Several values share the least key. The first of them is taken.", "Give each value a key of its own."));
        return ok ? answer : null;
      }
      case "least":
      case "most":
      case "product":
      case "sum": {
        let result: number | null = null;
        let ok: boolean = true;
        for (const [i, term] of expression.values.entries()) {
          const value: number | null = child(term, path, "values", i);
          if (value === null) {
            ok = false;
            continue;
          }
          if (!ok) continue;
          if (result === null) result = value;
          else if (expression.type === "sum") result += value;
          else if (expression.type === "product") result *= value;
          else if (expression.type === "least")
            result = Math.min(result, value);
          else result = Math.max(result, value);
          // Catch overflow before a later zero or opposite infinity can turn it into NaN.
          if (overflowsBinary64(result)) ok = false;
        }
        return ok ? result : null;
      }
    }
  }
}
