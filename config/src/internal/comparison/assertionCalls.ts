import * as ts from "typescript/ast";

/** Find checks and the scalar declarations supplying their bounds in this file. */
export function assertionCalls(source: ts.SourceFile): ReadonlySet<ts.Node> {
  const scopes = new Map<ts.Node, Map<string, ts.Node>>();
  const imports = new Map<string, boolean>();
  const helpers = /^(?:assert(?:[A-Z_].*)?|expect|near|[nqv]close|nrows)$/u;
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) ||
        !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const direct = /^(?:node:)?assert(?:\/strict)?$/u.test(statement.moduleSpecifier.text);
    const clause = statement.importClause;
    if (clause?.name) imports.set(clause.name.text, direct || helpers.test(clause.name.text));
    const bindings = clause?.namedBindings;
    if (!bindings) continue;
    if (ts.isNamespaceImport(bindings)) imports.set(bindings.name.text, direct);
    else for (const binding of bindings.elements)
      imports.set(binding.name.text, direct || helpers.test((binding.propertyName ?? binding.name).text));
  }

  // Index before resolving. A later declaration can hide an outer helper throughout a block.
  function index(node: ts.Node, scope: ts.Node): void {
    if (ts.isTypeNode(node)) return;
    if ((ts.isFunctionDeclaration(node) || ts.isVariableDeclaration(node) ||
         ts.isParameterDeclaration(node) || ts.isBindingElement(node)) &&
        node.name && ts.isIdentifier(node.name)) {
      let names = scopes.get(scope);
      if (!names) scopes.set(scope, names = new Map());
      names.set(node.name.text, node);
    }
    const inner = ts.isBlock(node) || ts.isFunctionLike(node) || ts.isForStatement(node) ||
      ts.isForOfStatement(node) || ts.isForInStatement(node) || ts.isCatchClause(node) ? node : scope;
    node.forEachChild((child) => index(child, inner));
  }
  index(source, source);
  function local(name: ts.Identifier): ts.Node | undefined {
    for (let scope = name.parent; ; scope = scope.parent) {
      const declaration = scopes.get(scope)?.get(name.text);
      if (declaration || scope === source) return declaration;
    }
  }
  function constant(node: ts.Node): ts.Expression | undefined {
    if (ts.isParameterDeclaration(node)) return node.initializer;
    return ts.isVariableDeclaration(node) && (node.parent.flags & ts.NodeFlags.Const)
      ? node.initializer : undefined;
  }

  const classified = new Map<ts.Node, boolean>();
  function assertion(node: ts.Expression): boolean {
    if (ts.isIdentifier(node)) {
      const declaration = local(node);
      if (!declaration) return imports.get(node.text) ?? helpers.test(node.text);
      const known = classified.get(declaration);
      if (known !== undefined) return known;
      classified.set(declaration, false); // Stop cycles of local aliases.
      const value = ts.isFunctionDeclaration(declaration) ? declaration : constant(declaration);
      let checks = false;
      if (value && (ts.isFunctionDeclaration(value) || ts.isFunctionExpression(value) ||
                    ts.isArrowFunction(value))) {
        const body = value.body;
        if (body) checks = ts.isBlock(body)
          ? body.statements.some((part) => ts.isExpressionStatement(part) &&
            ts.isCallExpression(part.expression) && assertion(part.expression.expression))
          : ts.isCallExpression(body) && assertion(body.expression);
      } else if (value && !ts.isCallExpression(value)) checks = assertion(value);
      classified.set(declaration, checks);
      return checks;
    }
    if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression) &&
        !local(node.expression) && imports.has(node.expression.text) && helpers.test(node.name.text))
      return true;
    // Follow a matcher chain such as expect(x).resolves.not.toEqual(y).
    return (ts.isCallExpression(node) || ts.isPropertyAccessExpression(node) ||
            ts.isElementAccessExpression(node) || ts.isParenthesizedExpression(node) ||
            ts.isNonNullExpression(node)) && assertion(node.expression);
  }

  const selected = new Set<ts.Node>();
  function trace(node: ts.Expression): void {
    if (ts.isIdentifier(node)) {
      const declaration = local(node);
      const value = declaration && constant(declaration);
      if (!value || selected.has(value) ||
          !(ts.isNumericLiteral(value) || ts.isBigIntLiteral(value) || ts.isIdentifier(value) ||
            ts.isBinaryExpression(value) || ts.isPrefixUnaryExpression(value) ||
            ts.isParenthesizedExpression(value) || ts.isAsExpression(value))) return;
      selected.add(value);
      trace(value);
    } else if (ts.isBinaryExpression(node)) {
      trace(node.left);
      trace(node.right);
    } else if (ts.isPrefixUnaryExpression(node)) trace(node.operand);
    else if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) trace(node.expression);
  }
  function visit(node: ts.Node, inside: boolean): void {
    if (ts.isTypeNode(node)) return;
    if (ts.isCallExpression(node) && assertion(node.expression)) {
      selected.add(node);
      inside = true;
      // The first argument is the observed fixture, except on a chained matcher.
      const first = ts.isPropertyAccessExpression(node.expression) &&
        node.expression.name.text.startsWith("to") ? 0 : 1;
      for (let i = first; i < node.arguments.length; ++i) trace(node.arguments[i]);
    }
    if (inside && ts.isBinaryExpression(node)) trace(node);
    node.forEachChild((child) => visit(child, inside));
  }
  visit(source, false);
  return selected;
}
