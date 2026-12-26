import * as ts from "typescript/ast";

/** Read original spellings, including signs, from assertion arguments. */
export function numericArguments(source: ts.SourceFile): Map<number, string[]> {
  const names: Set<string> = new Set(["assert", "expect"]);
  const suites: Set<string> = new Set();
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) ||
        !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const module: string = statement.moduleSpecifier.text;
    const direct: boolean = /^(?:node:)?assert(?:\/strict)?$/u.test(module);
    if (!direct && module !== "vitest" && module !== "@jest/globals") continue;
    const clause: ts.ImportClause | undefined = statement.importClause;
    if (direct && clause?.name) names.add(clause.name.text);
    const bindings: ts.NamedImportBindings | undefined = clause?.namedBindings;
    if (!bindings) continue;
    if (ts.isNamespaceImport(bindings))
      (direct ? names : suites).add(bindings.name.text);
    else
      for (const binding of bindings.elements) {
        const name: string = (binding.propertyName ?? binding.name).text;
        if (direct || name === "expect" || name === "assert")
          names.add(binding.name.text);
      }
  }
  // Follow the receiver through e.g. expect(x).resolves.not.toEqual(y).
  function assertion(node: ts.Expression): boolean {
    if (ts.isIdentifier(node)) return names.has(node.text);
    if (ts.isPropertyAccessExpression(node) &&
        ts.isIdentifier(node.expression) && suites.has(node.expression.text))
      return node.name.text === "expect" || node.name.text === "assert";
    if (ts.isCallExpression(node) || ts.isPropertyAccessExpression(node) ||
        ts.isElementAccessExpression(node) || ts.isParenthesizedExpression(node) ||
        ts.isNonNullExpression(node)) return assertion(node.expression);
    return false;
  }
  const values: Map<number, string[]> = new Map();
  function visit(node: ts.Node, inside: boolean): void {
    if (ts.isTypeNode(node)) return;
    if (inside && (ts.isNumericLiteral(node) || ts.isBigIntLiteral(node))) {
      const parent: ts.Node = node.parent;
      const sign: string = ts.isPrefixUnaryExpression(parent)
        ? parent.operator === ts.SyntaxKind.MinusToken ? "-"
          : parent.operator === ts.SyntaxKind.PlusToken ? "+" : ""
        : "";
      const line: number =
        source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
      const row: string[] = values.get(line) ?? [];
      row.push(sign + node.getText(source));
      values.set(line, row);
      return;
    }
    const active: boolean =
      inside || (ts.isCallExpression(node) && assertion(node.expression));
    node.forEachChild((child: ts.Node): void => visit(child, active));
  }
  visit(source, false);
  return values;
}
