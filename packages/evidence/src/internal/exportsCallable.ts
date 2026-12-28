import { parse } from "@babel/parser";
import fs from "node:fs";

/**
 * Tell whether a module can export something callable, without running it.
 *
 * Kept beside `@wrtnlabs/evidence` because a `symbol: "function"` claim over
 * files with no callable export selects an empty host population and passes
 * vacuously, and creating the configuration must not load the checker.
 *
 * An export counts unless its own source proves that it is no function: a type,
 * an enum, a literal, or an object or class with nothing callable in it. The
 * result of a call, an import and a re-export are unknown here and count. A
 * module that cannot be parsed exports nothing.
 */
export function exportsCallable(file: string): boolean {
  let body: Statement[];
  try {
    body = parse(fs.readFileSync(file, "utf8"), {
      sourceType: "module",
      plugins: ["typescript", "decorators-legacy"],
    }).program.body;
  } catch (error) {
    if (error instanceof SyntaxError) return false;
    throw error;
  }
  return exportsFrom(body);
}

type Statement = ReturnType<typeof parse>["program"]["body"][number];
type Expression = NonNullable<
  Extract<
    Statement,
    { type: "VariableDeclaration" }
  >["declarations"][number]["init"]
>;
type ClassDeclaration = Extract<Statement, { type: "ClassDeclaration" }>;

/** Judge the exports of a module or a namespace. */
function exportsFrom(statements: readonly Statement[]): boolean {
  const locals: Map<string, boolean> = new Map();
  for (const statement of statements)
    for (const [name, callable] of declare(statement))
      // An overload or a merged declaration adds to its name.
      locals.set(name, callable || locals.get(name) === true);
  const named = (name: string): boolean => locals.get(name) ?? true;
  return statements.some((statement: Statement): boolean => {
    if (statement.type === "ExportAllDeclaration")
      return statement.exportKind !== "type";
    if (statement.type === "ExportNamedDeclaration") {
      if (statement.exportKind === "type") return false;
      if (statement.declaration)
        return declare(statement.declaration).some(
          ([, callable]): boolean => callable,
        );
      return statement.specifiers.some(
        (specifier): boolean =>
          specifier.type !== "ExportSpecifier" ||
          (specifier.exportKind !== "type" &&
            (Boolean(statement.source) || named(specifier.local.name))),
      );
    }
    if (statement.type !== "ExportDefaultDeclaration") return false;
    const value: typeof statement.declaration = statement.declaration;
    if (value.type === "Identifier") return named(value.name);
    if (value.type === "TSDeclareFunction") return false;
    if (value.type === "FunctionDeclaration") return true;
    if (value.type === "ClassDeclaration") return holdsMethod(value);
    return mayCall(value);
  });
}

/** List the names a declaration binds, and whether each may be callable. */
function declare(statement: Statement): [name: string, callable: boolean][] {
  if (statement.type === "ImportDeclaration")
    return statement.specifiers.map(({ local }): [string, boolean] => [
      local.name,
      statement.importKind !== "type",
    ]);
  if (statement.type === "FunctionDeclaration")
    return statement.id ? [[statement.id.name, true]] : [];
  if (
    statement.type === "TSDeclareFunction" ||
    statement.type === "TSInterfaceDeclaration" ||
    statement.type === "TSTypeAliasDeclaration" ||
    statement.type === "TSEnumDeclaration"
  )
    return statement.id ? [[statement.id.name, false]] : [];
  if (statement.type === "ClassDeclaration")
    return statement.id
      ? [[statement.id.name, !statement.declare && holdsMethod(statement)]]
      : [];
  if (statement.type === "TSModuleDeclaration")
    return statement.id.type === "Identifier"
      ? [
          [
            statement.id.name,
            !statement.declare && moduleBodyCallable(statement.body),
          ],
        ]
      : [];
  if (statement.type === "VariableDeclaration")
    return statement.declarations.flatMap(
      ({ id, init }): [string, boolean][] => {
        const callable: boolean =
          !statement.declare &&
          (init === null || init === undefined
            ? statement.kind !== "const"
            : mayCall(init));
        if (id.type === "Identifier") return [[id.name, callable]];
        // A destructured value comes from elsewhere.
        const names: string[] = collectPatternNames(id);
        return names.length > 0
          ? names.map((name: string): [string, boolean] => [
              name,
              !statement.declare,
            ])
          : [["", !statement.declare]];
      },
    );
  return [];
}

/** Walk a namespace body, recursing through dotted nested namespaces. */
function moduleBodyCallable(
  body: Extract<Statement, { type: "TSModuleDeclaration" }>["body"],
): boolean {
  if (!body) return false;
  if (body.type === "TSModuleBlock") return exportsFrom(body.body);
  if (body.type === "TSModuleDeclaration")
    return !body.declare && moduleBodyCallable(body.body);
  return false;
}

/** Collect every identifier bound by a destructuring pattern. */
function collectPatternNames(pattern: unknown): string[] {
  if (!pattern || typeof pattern !== "object" || !("type" in pattern))
    return [];
  const node: {
    type: string;
    name?: string;
    argument?: unknown;
    left?: unknown;
    elements?: readonly unknown[];
    properties?: readonly { type: string; argument?: unknown; value?: unknown }[];
  } = pattern as {
    type: string;
    name?: string;
    argument?: unknown;
    left?: unknown;
    elements?: readonly unknown[];
    properties?: readonly { type: string; argument?: unknown; value?: unknown }[];
  };
  if (node.type === "Identifier" && typeof node.name === "string")
    return [node.name];
  if (node.type === "RestElement") return collectPatternNames(node.argument);
  if (node.type === "AssignmentPattern") return collectPatternNames(node.left);
  if (node.type === "ArrayPattern" && Array.isArray(node.elements))
    return node.elements.flatMap((element: unknown): string[] =>
      collectPatternNames(element),
    );
  if (node.type === "ObjectPattern" && Array.isArray(node.properties))
    return node.properties.flatMap((property): string[] =>
      property.type === "RestElement"
        ? collectPatternNames(property.argument)
        : collectPatternNames(property.value),
    );
  return [];
}

/** Tell whether a class offers something callable to its users. */
function holdsMethod(declaration: ClassDeclaration): boolean {
  return (
    Boolean(declaration.superClass) ||
    declaration.body.body.some((member): boolean => {
      if (
        (member.type !== "ClassMethod" && member.type !== "ClassProperty") ||
        member.accessibility === "private" ||
        member.accessibility === "protected"
      )
        return false;
      return member.type === "ClassMethod"
        ? member.kind === "method"
        : mayCall(member.value);
    })
  );
}

/** Tell whether an expression can yield a function. */
function mayCall(expression: Expression | null | undefined): boolean {
  if (!expression || VALUES.has(expression.type)) return false;
  if (
    expression.type === "TSAsExpression" ||
    expression.type === "TSNonNullExpression" ||
    expression.type === "TSSatisfiesExpression" ||
    expression.type === "TSTypeAssertion" ||
    expression.type === "ParenthesizedExpression"
  )
    return mayCall(expression.expression);
  if (expression.type === "ArrayExpression")
    return expression.elements.some(
      (element): boolean =>
        element?.type === "SpreadElement" || mayCall(element),
    );
  if (expression.type === "ObjectExpression")
    return expression.properties.some(
      (property): boolean =>
        property.type !== "ObjectProperty" ||
        mayCall(property.value as Expression),
    );
  return true;
}

/** Expressions whose value is never a function. */
const VALUES: ReadonlySet<Expression["type"]> = new Set<Expression["type"]>([
  "StringLiteral",
  "NumericLiteral",
  "BooleanLiteral",
  "BigIntLiteral",
  "NullLiteral",
  "RegExpLiteral",
  "TemplateLiteral",
  "UnaryExpression",
  "BinaryExpression",
]);
