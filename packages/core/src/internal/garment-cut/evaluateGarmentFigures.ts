import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import { createGarmentError } from "./createGarmentError";

/**
 * Compute a declaration's figures in order, each once.
 *
 * FreeSewing 8a8de5a271 (MIT) drafts compute a design's values from its
 * measurements and options before they place points, as
 * `designs/penelope/src/shape.mjs` and `designs/charlie/src/back.mjs` do, and
 * GarmentCode d449629979 (MIT) components do from their body and design
 * parameters, as `assets/garment_programs/skirt_paneled.py` does. The compiler
 * computes those values here from the declared formulas, so that a family only
 * states them.
 *
 * @returns Every figure's value by id. A figure that reads one not before it,
 *   or has no finite value of its own, is refused; one that fails only through
 *   a failed figure it reads is not named again.
 */
export function evaluateGarmentFigures(
  declaration: IAutoMovieGarmentDeclaration,
  errors: IAutoMovieArchetypeError[],
): Record<string, number> {
  const values: Record<string, number> = {};
  for (const { id, value } of declaration.figures ?? []) {
    const missing: string[] = [];
    // A figure that reads a failed one fails with it; only the first is named.
    let inherited: boolean = false;
    const result: number = evaluate(value);
    if (missing.length)
      errors.push(createGarmentError(declaration, `figures[${id}]`, value,
        `${missing.map((name) => `"${name}"`).join(", ")} is no figure before "${id}"`));
    else if (!Number.isFinite(result) && !inherited)
      errors.push(createGarmentError(declaration, `figures[${id}]`, value,
        `"${id}" has no finite value`));
    values[id] = result;

    function evaluate(formula: IAutoMovieGarmentDeclaration.Formula): number {
      if (typeof formula === "number") return formula;
      if (typeof formula === "string") {
        if (Object.hasOwn(values, formula)) {
          if (!Number.isFinite(values[formula]!)) inherited = true;
          return values[formula]!;
        }
        missing.push(formula);
        return NaN;
      }
      if ("sum" in formula) return formula.sum.reduce((sum: number, one) => sum + evaluate(one), 0);
      if ("product" in formula)
        return formula.product.reduce((product: number, one) => product * evaluate(one), 1);
      if ("least" in formula) return Math.min(...formula.least.map(evaluate));
      if ("most" in formula) return Math.max(...formula.most.map(evaluate));
      if ("leastBy" in formula) {
        let least: number = Infinity;
        let chosen: number = NaN;
        for (const { by, value } of formula.leastBy) {
          const key: number = evaluate(by);
          const one: number = evaluate(value);
          if (key < least) {
            least = key;
            chosen = one;
          }
        }
        return chosen;
      }
      return Math.tan(evaluate(formula.tan) * Math.PI / 180);
    }
  }
  return values;
}
