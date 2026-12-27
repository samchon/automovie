import * as ts from "typescript/ast";

/** Find checks and the scalar declarations supplying their bounds in this file. */
export function assertionCalls(source: ts.SourceFile): ReadonlySet<ts.Node> {
  const scopes: Map<ts.Node, Map<string, ts.Node>> = new Map();
  const imports: Map<string, boolean> = new Map();
  const helpers: RegExp = /^(?:assert(?:[A-Z_].*)?|expect|near(?:All)?|[nqv]close|nrows)$/u;
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) ||
        !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const direct: boolean = /^(?:node:)?assert(?:\/strict)?$/u.test(
      statement.moduleSpecifier.text,
    );
    const clause: ts.ImportDeclaration["importClause"] = statement.importClause;
    if (clause?.name)
      imports.set(clause.name.text, direct || helpers.test(clause.name.text));
    const bindings: ts.ImportClause["namedBindings"] = clause?.namedBindings;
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
      let names: Map<string, ts.Node> | undefined = scopes.get(scope);
      if (!names) scopes.set(scope, names = new Map());
      names.set(node.name.text, node);
    }
    const inner: ts.Node = ts.isBlock(node) || ts.isFunctionLike(node) || ts.isForStatement(node) ||
      ts.isForOfStatement(node) || ts.isForInStatement(node) || ts.isCatchClause(node) ? node : scope;
    node.forEachChild((child: ts.Node): void => index(child, inner));
  }
  index(source, source);
  function local(name: ts.Identifier): ts.Node | undefined {
    for (let scope: ts.Node = name.parent;; scope = scope.parent) {
      const declaration: ts.Node | undefined = scopes.get(scope)?.get(
        name.text,
      );
      if (declaration || scope === source) return declaration;
    }
  }
  function constant(node: ts.Node): ts.Expression | undefined {
    if (ts.isParameterDeclaration(node)) return node.initializer;
    return ts.isVariableDeclaration(node) && (node.parent.flags & ts.NodeFlags.Const)
      ? node.initializer
      : undefined;
  }

  // Resolve calls to declarations first. Propagate checks to callers once per
  // declaration so a back edge cannot freeze a recursive helper at false.
  const classified: Set<ts.Node> = new Set();
  const callers: Map<ts.Node, Set<ts.Node>> = new Map();
  function target(node: ts.Expression): ts.Node | boolean {
    if (ts.isIdentifier(node))
      return local(node) ?? imports.get(node.text) ?? helpers.test(node.text);
    if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression) &&
        !local(node.expression) && imports.has(node.expression.text) && helpers.test(node.name.text))
      return true;
    // Follow a matcher chain such as expect(x).resolves.not.toEqual(y).
    return (ts.isCallExpression(node) || ts.isPropertyAccessExpression(node) ||
            ts.isElementAccessExpression(node) || ts.isParenthesizedExpression(node) ||
            ts.isNonNullExpression(node)) && target(node.expression);
  }
  function connect(owner: ts.Node, expression: ts.Expression): void {
    const callee: ts.Node | boolean = target(expression);
    if (callee === true) classified.add(owner);
    else if (callee !== false) {
      let parents: Set<ts.Node> | undefined = callers.get(callee);
      if (!parents) callers.set(callee, parents = new Set());
      parents.add(owner);
    }
  }
  function inspect(owner: ts.Node, node: ts.Node): void {
    if (ts.isTypeNode(node) || ts.isFunctionLike(node)) return;
    if (ts.isCallExpression(node)) connect(owner, node.expression);
    node.forEachChild((child: ts.Node): void => inspect(owner, child));
  }
  for (const names of scopes.values()) {
    for (const declaration of names.values()) {
      const value: ts.Expression | ts.FunctionDeclaration | undefined =
        ts.isFunctionDeclaration(declaration)
          ? declaration
          : constant(declaration);
      if (!value) continue;
      if (
        ts.isFunctionDeclaration(value) ||
        ts.isFunctionExpression(value) ||
        ts.isArrowFunction(value)
      ) {
        if (value.body) inspect(declaration, value.body);
      } else if (!ts.isCallExpression(value)) connect(declaration, value);
    }
  }
  for (const callee of classified)
    for (const caller of callers.get(callee) ?? []) classified.add(caller);
  function assertion(node: ts.Expression): boolean {
    const callee: ts.Node | boolean = target(node);
    return typeof callee === "boolean" ? callee : classified.has(callee);
  }

  const selected: Set<ts.Node> = new Set();
  function trace(node: ts.Expression): void {
    if (ts.isIdentifier(node)) {
      const declaration: ts.Node | undefined = local(node);
      const value: ts.Expression | undefined = declaration &&
        constant(declaration);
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
    else if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node))
      trace(node.expression);
  }
  function visit(node: ts.Node, inside: boolean): void {
    if (ts.isTypeNode(node)) return;
    if (ts.isCallExpression(node) && assertion(node.expression)) {
      selected.add(node);
      inside = true;
      // The first argument is the observed fixture, except on a chained matcher.
      const first: number = ts.isPropertyAccessExpression(node.expression) &&
        node.expression.name.text.startsWith("to") ? 0 : 1;
      for (let i: number = first; i < node.arguments.length; ++i)
        trace(node.arguments[i]);
    }
    if (inside && ts.isBinaryExpression(node)) trace(node);
    node.forEachChild((child: ts.Node): void => visit(child, inside));
  }
  visit(source, false);
  return selected;
}
