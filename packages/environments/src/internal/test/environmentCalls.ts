import assert from "node:assert/strict";
import { type ESTree, parseSync, Visitor } from "rolldown/utils";

export function environmentCalls(file: string, source: string): ReadonlySet<string> {
  const calls = new Set<string>();
  if (!source.includes("@automovie/environments")) return calls;
  const parsed = parseSync(file, source);
  assert.equal(parsed.errors.length, 0, file + ": " + JSON.stringify(parsed.errors));
  const program = parsed.program;
  const scopes = [new Map<string, string | undefined>()];
  const scope = () => scopes[scopes.length - 1]!;
  const enter = (): void => { scopes.push(new Map()); };
  const leave = (): void => { scopes.pop(); };
  const member = (owner: string | undefined, name: string): string | undefined =>
    owner === undefined ? undefined : owner === "" ? name : owner + "." + name;

  function resolve(node: ESTree.Expression | null): string | undefined {
    if (!node) return undefined;
    if (node.type === "Identifier") {
      for (let i = scopes.length - 1; i >= 0; --i)
        if (scopes[i]!.has(node.name)) return scopes[i]!.get(node.name);
    }
    if (node.type === "MemberExpression") {
      if (!node.computed && node.property.type === "Identifier")
        return member(resolve(node.object), node.property.name);
      if (node.property.type === "Literal" && typeof node.property.value === "string")
        return member(resolve(node.object), node.property.value);
    }
    if (node.type === "TSAsExpression" || node.type === "TSNonNullExpression" ||
        node.type === "ParenthesizedExpression" || node.type === "TSSatisfiesExpression")
      return resolve(node.expression);
    return undefined;
  }

  function bind(
    pattern: ESTree.BindingPattern | ESTree.ParamPattern | ESTree.BindingRestElement,
    value?: string,
    target = scope(),
  ): void {
    switch (pattern.type) {
      case "Identifier":
        target.set(pattern.name, value);
        break;
      case "ObjectPattern":
        for (const prop of pattern.properties) {
          if (prop.type === "RestElement") bind(prop.argument, undefined, target);
          else bind(prop.value, !prop.computed && prop.key.type === "Identifier"
            ? member(value, prop.key.name) : undefined, target);
        }
        break;
      case "ArrayPattern":
        for (const item of pattern.elements) if (item) bind(item, undefined, target);
        break;
      case "RestElement": bind(pattern.argument, undefined, target); break;
      case "AssignmentPattern": bind(pattern.left, value, target); break;
      case "TSParameterProperty": bind(pattern.parameter, undefined, target); break;
    }
  }

  // Collect var declarations before resolving calls, including declarations in
  // nested blocks. A separate function owns its own declarations and writes.
  const owners: object[] = [program];
  const hoisted = new WeakMap<object, ESTree.BindingPattern[]>();
  const variables = new WeakSet<object>();
  const pushOwner = (node: object): void => { owners.push(node); };
  const popOwner = (): void => { owners.pop(); };
  new Visitor({
    FunctionDeclaration: pushOwner, "FunctionDeclaration:exit": popOwner,
    FunctionExpression: pushOwner, "FunctionExpression:exit": popOwner,
    ArrowFunctionExpression: pushOwner, "ArrowFunctionExpression:exit": popOwner,
    VariableDeclaration(node) {
      if (node.kind !== "var") return;
      const owner = owners.at(-1)!;
      const names = hoisted.get(owner) ?? [];
      for (const declaration of node.declarations) {
        names.push(declaration.id);
        variables.add(declaration);
      }
      hoisted.set(owner, names);
    },
  }).visit(program);
  const functions = [0];
  const functionIndex = () => functions.at(-1)!;
  function enterFunction(node: ESTree.Function | ESTree.ArrowFunctionExpression): void {
    if (node.type === "FunctionDeclaration" && node.id) bind(node.id);
    enter();
    functions.push(scopes.length - 1);
    for (const name of hoisted.get(node) ?? []) bind(name);
    if (node.id) bind(node.id);
    for (const param of node.params) bind(param);
  }

  function leaveFunction(): void {
    functions.pop();
    leave();
  }

  function enterBlock(node: ESTree.BlockStatement): void {
    enter();
    // A local declaration hides an import even before the declaration's first use.
    for (const statement of node.body) {
      if (statement.type === "FunctionDeclaration" || statement.type === "ClassDeclaration") {
        if (statement.id) bind(statement.id);
      } else if (statement.type === "VariableDeclaration" && statement.kind !== "var") {
        for (const declaration of statement.declarations) bind(declaration.id);
      }
    }
  }

  for (const name of hoisted.get(program) ?? []) bind(name);
  for (const statement of program.body) {
    if (statement.type !== "ImportDeclaration" || statement.importKind === "type" ||
        statement.source.value !== "@automovie/environments") continue;
    for (const entry of statement.specifiers) {
      if (entry.type === "ImportNamespaceSpecifier") bind(entry.local, "");
      if (entry.type === "ImportSpecifier" && entry.importKind !== "type")
        bind(entry.local, entry.imported.type === "Identifier" ? entry.imported.name : entry.imported.value);
    }
  }
  new Visitor({
    FunctionDeclaration: enterFunction, "FunctionDeclaration:exit": leaveFunction,
    FunctionExpression: enterFunction, "FunctionExpression:exit": leaveFunction,
    ArrowFunctionExpression: enterFunction, "ArrowFunctionExpression:exit": leaveFunction,
    BlockStatement: enterBlock, "BlockStatement:exit": leave,
    ForStatement: enter, "ForStatement:exit": leave,
    ForOfStatement: enter, "ForOfStatement:exit": leave,
    ForInStatement: enter, "ForInStatement:exit": leave,
    CatchClause(node) { enter(); if (node.param) bind(node.param); },
    "CatchClause:exit": leave,
    "VariableDeclarator:exit"(node) {
      if (variables.has(node) && !node.init) return;
      bind(node.id, resolve(node.init), variables.has(node) ? scopes[functionIndex()]! : scope());
    },
    "AssignmentExpression:exit"(node) {
      if (node.left.type !== "Identifier") return;
      const name = node.left.name;
      for (let i = scopes.length - 1; i >= 0; --i) {
        if (!scopes[i]!.has(name)) continue;
        scopes[Math.max(i, functionIndex())]!.set(name, node.operator === "=" ? resolve(node.right) : undefined);
        break;
      }
    },
    CallExpression(node) {
      const name = resolve(node.callee);
      if (name) calls.add(name);
    },
  }).visit(program);
  return calls;
}
