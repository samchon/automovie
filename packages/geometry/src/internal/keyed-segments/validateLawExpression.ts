import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IKeyedSegmentFault } from "./IKeyedSegmentFault";

const DISALLOWED_OPERATORS: ReadonlySet<string> = new Set([
  "min",
  "max",
  ">",
  "<",
  ">=",
  "<=",
  "==",
  "!=",
]);

const DISALLOWED_FUNCTIONS: ReadonlySet<string> = new Set([
  "ordered",
  "floor",
  "ceil",
  "round",
  "abs",
  "sign",
]);

/**
 * Inspect a one-parameter curve law expression and report non-smooth operations
 * (`floor`, `min`, `max` and comparisons) or unbound symbols in deterministic order.
 */
export function validateLawExpression(
  expr: IAutoMovieModelDeclaration.IExpression<string>,
  parameter: string,
  basePath: readonly (string | number)[],
  segmentKey: string,
): IKeyedSegmentFault[] {
  const faults: IKeyedSegmentFault[] = [];
  visit(expr, basePath);
  return faults;

  function visit(
    node: IAutoMovieModelDeclaration.IExpression<string>,
    path: readonly (string | number)[],
  ): void {
    if (typeof node === "number") {
      return;
    }
    if ("dimension" in node) {
      if (node.dimension !== parameter) {
        faults.push({
          kind: "invalid-parameter",
          path,
          keys: [segmentKey],
          message: `Law on segment "${segmentKey}" references unknown parameter "${node.dimension}" (expected "${parameter}")`,
        });
      }
      return;
    }
    if ("operator" in node) {
      const op: string = node.operator;
      if (DISALLOWED_OPERATORS.has(op)) {
        faults.push({
          kind: "discontinuous-law",
          path,
          keys: [segmentKey],
          operator: op,
          message: `Disallowed non-smooth operator "${op}" in parametric law on segment "${segmentKey}"`,
        });
      }
      visit(node.left, [...path, "left"]);
      visit(node.right, [...path, "right"]);
      return;
    }
    if ("function" in node) {
      const fn: string = node.function;
      if (DISALLOWED_FUNCTIONS.has(fn)) {
        faults.push({
          kind: "discontinuous-law",
          path,
          keys: [segmentKey],
          operator: fn,
          message: `Disallowed non-smooth function "${fn}" in parametric law on segment "${segmentKey}"`,
        });
      }
      if (node.function === "ordered") {
        node.by.forEach((key, i) => visit(key, [...path, "by", i]));
        node.values.forEach((value, i) => visit(value, [...path, "values", i]));
        visit(node.index, [...path, "index"]);
      } else visit(node.of, [...path, "of"]);
    }
  }
}
