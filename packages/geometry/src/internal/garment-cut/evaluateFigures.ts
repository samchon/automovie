import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSection,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  acosBinary64, asinBinary64, atan2Binary64, atanBinary64, cbrtBinary64, cosBinary64,
  expBinary64, hypotBinary64, logBinary64, powBinary64, sinBinary64, tanBinary64,
} from "../binary64/binary64Operations";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { familyFinding } from "../family/familyFinding";
import type { ICutInput } from "./ICutInput";

/**
 * Read the figures of a garment in their order, each by the ones before it. One that cannot
 * be read has no value, and neither has what reads it. The others keep theirs.
 *
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode): figures that depend on others
 */
export function evaluateFigures({ garment, sections, joints }: ICutInput): IAutoMovieResult<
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

  function landmark(
    name: string, path: (string | number)[], field: string,
  ): IAutoMovieVector3 | undefined {
    const point = joints && Object.hasOwn(joints, name) ? joints[name] : undefined;
    if (!point) errors.push(familyFinding("garment.figures", "reference", [...path, field], name,
      "The wearer has no such joint.", "Use a named joint of the selected wearer."));
    return point;
  }

  function invalid(path: (string | number)[], field: string, value: number): null {
    errors.push(familyFinding("garment.figures", "range", [...path, field], value,
      "The operand is outside the real domain of the function.", "Choose a real-valued operand in its domain."));
    return null;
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
      case "wearerJoint":
        return landmark(expression.joint, path, "joint")?.[expression.axis] ?? null;
      case "wearerDistance":
      case "wearerAngle": {
        const from = landmark(expression.from, path, "from");
        const to = landmark(expression.to, path, "to");
        if (!from || !to) return null;
        if (expression.type === "wearerDistance")
          return hypotBinary64(to.x - from.x, to.y - from.y, to.z - from.z);
        const { rise, run } = expression;
        let y = to[rise] - from[rise];
        let x = to[run] - from[run];
        if (rise === run || (x === 0 && y === 0)) {
          errors.push(familyFinding("garment.figures", "range", [...path], null,
            "The joint displacement has no directed projection.",
            "Use two distinct axes and endpoints separated in that plane."));
          return null;
        }
        if (overflowsBinary64(x) || overflowsBinary64(y)) {
          x = to[run] / 2 - from[run] / 2;
          y = to[rise] / 2 - from[rise] / 2;
        }
        return atan2Binary64(y, x) * (180 / Math.PI);
      }
      case "difference":
      case "power": {
        const left = child(expression.left, path, "left");
        const right = child(expression.right, path, "right");
        if (left === null || right === null) return null;
        if (expression.type === "difference") return left - right;
        if ((left === 0 && right < 0) || (left < 0 && !Number.isInteger(right)))
          return invalid(path, "right", right);
        return powBinary64(left, right);
      }
      case "sqrt":
      case "cbrt":
      case "ln":
      case "exp":
      case "floor":
      case "asin":
      case "acos":
      case "atan": {
        const value = child(expression.of, path, "of");
        if (value === null) return null;
        if (expression.type === "sqrt") return value < 0 ? invalid(path, "of", value) : Math.sqrt(value);
        if (expression.type === "cbrt") return cbrtBinary64(value);
        if (expression.type === "ln") return value <= 0 ? invalid(path, "of", value) : logBinary64(value);
        if (expression.type === "exp") return expBinary64(value);
        if (expression.type === "floor") return Math.floor(value);
        if (expression.type === "atan") return atanBinary64(value) * (180 / Math.PI);
        if (Math.abs(value) > 1) return invalid(path, "of", value);
        return (expression.type === "asin" ? asinBinary64(value) : acosBinary64(value)) * (180 / Math.PI);











      }
      case "sin":
      case "cos": {
        const degrees = child(expression.degrees, path, "degrees");
        if (degrees === null) return null;
        const angle = degrees % 360;
        if (expression.type === "sin")
          return angle % 180 === 0 ? 0 : sinBinary64(angle * (Math.PI / 180));
        return Math.abs(angle % 180) === 90 ? 0 : cosBinary64(angle * (Math.PI / 180));
      }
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
