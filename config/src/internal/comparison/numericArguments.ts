import * as ts from "typescript/ast";

import { assertionCalls } from "./assertionCalls.ts";

/** Read signed literals and comparisons in source order, once per occurrence. */
export function numericArguments(
  source: ts.SourceFile,
  operators: Map<number, string[]>,
): Map<number, string[]> {
  const selected: ReadonlySet<ts.Node> = assertionCalls(source);
  const values: Map<number, string[]> = new Map();
  function record(
    rows: Map<number, string[]>,
    node: ts.Node,
    token: string,
  ): void {
    const line: number = source.getLineAndCharacterOfPosition(node.getStart(source)).line +
      1;
    const row: string[] = rows.get(line) ?? [];
    row.push(token);
    rows.set(line, row);
  }
  function visit(node: ts.Node, inside: boolean): void {
    if (ts.isTypeNode(node)) return;
    const active: boolean = inside || selected.has(node);
    if (active && (ts.isNumericLiteral(node) || ts.isBigIntLiteral(node))) {
      const parent: ts.Node = node.parent;
      const sign: string = ts.isPrefixUnaryExpression(parent)
        ? parent.operator === ts.SyntaxKind.MinusToken
          ? "-"
          : parent.operator === ts.SyntaxKind.PlusToken
            ? "+"
            : ""
        : "";
      record(values, node, sign + node.getText(source));
      return;
    }
    if (active && ts.isBinaryExpression(node)) {
      const op: string = node.operatorToken.getText(source);
      if (/^(?:[<>]=?|[!=]==?)$/u.test(op))
        record(operators, node.operatorToken, op);
    }
    node.forEachChild((child: ts.Node): void => visit(child, active));
  }
  visit(source, false);
  return values;
}
