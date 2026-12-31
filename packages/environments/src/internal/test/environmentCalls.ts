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

  function bind(pattern: ESTree.BindingPattern | ESTree.ParamPattern | ESTree.BindingRestElement, value?: string): void {
    switch (pattern.type) {
      case "Identifier":
        scope().set(pattern.name, value);
        break;
      case "ObjectPattern":
        for (const prop of pattern.properties) {
          if (prop.type === "RestElement") bind(prop.argument);
          else bind(prop.value, !prop.computed && prop.key.type === "Identifier"
            ? member(value, prop.key.name) : undefined);
        }
        break;
      case "ArrayPattern":
        for (const item of pattern.elements) if (item) bind(item);
        break;
      case "RestElement": bind(pattern.argument); break;
      case "AssignmentPattern": bind(pattern.left, value); break;
      case "TSParameterProperty": bind(pattern.parameter); break;
    }
  }

  function enterFunction(node: ESTree.Function | ESTree.ArrowFunctionExpression): void {
    if (node.type === "FunctionDeclaration" && node.id) bind(node.id);
    enter();
    if (node.id) bind(node.id);
    for (const param of node.params) bind(param);
  }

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
    FunctionDeclaration: enterFunction, "FunctionDeclaration:exit": leave,
    FunctionExpression: enterFunction, "FunctionExpression:exit": leave,
    ArrowFunctionExpression: enterFunction, "ArrowFunctionExpression:exit": leave,
    BlockStatement: enter, "BlockStatement:exit": leave,
    CatchClause(node) { enter(); if (node.param) bind(node.param); },
    "CatchClause:exit": leave,
    VariableDeclarator(node) { bind(node.id, resolve(node.init)); },
    CallExpression(node) {
      const name = resolve(node.callee);
      if (name) calls.add(name);
    },
  }).visit(program);
  return calls;
}
