import { parseAst } from "vitest/node";

import { BUNDLED_MOCK_MEMBERS } from "./BUNDLED_MOCK_MEMBERS.ts";
import type { ISyntaxNode } from "./ISyntaxNode";

/**
 * Whether a test file may replace modules, which only Vitest's own loader does.
 *
 * It follows `vi` under each name the file imports it by. A member that is not
 * known to leave modules alone counts, and so does any other use of the object,
 * because the file then hides which member it calls.
 *
 * @param code The file as JavaScript.
 */
export function replacesModules(code: string): boolean {
  const objects: Set<string> = new Set();
  const namespaces: Set<string> = new Set();
  const program: ISyntaxNode = parseAst(code) as unknown as ISyntaxNode;
  for (const statement of program["body"] as ISyntaxNode[]) {
    if (
      statement.type !== "ImportDeclaration" ||
      (statement["source"] as ISyntaxNode)["value"] !== "vitest"
    )
      continue;
    for (const specifier of statement["specifiers"] as ISyntaxNode[]) {
      const local: string = nameOf(specifier["local"])!;
      if (specifier.type === "ImportNamespaceSpecifier") namespaces.add(local);
      else if (["vi", "vitest"].includes(nameOf(specifier["imported"]) ?? ""))
        objects.add(local);
    }
  }

  function isMockObject(node: ISyntaxNode): boolean {
    if (node.type === "Identifier") return objects.has(node["name"] as string);
    return node.type === "MemberExpression" &&
      namespaces.has(nameOf(node["object"]) ?? "") &&
      (node["computed"] === true ||
        ["vi", "vitest"].includes(nameOf(node["property"]) ?? ""));
  }

  function visit(value: unknown): boolean {
    if (Array.isArray(value)) return value.some(visit);
    if (!isNode(value) || value.type === "ImportDeclaration") return false;
    if (
      value.type === "MemberExpression" &&
      isMockObject(value["object"] as ISyntaxNode)
    )
      return value["computed"] === true ||
        !BUNDLED_MOCK_MEMBERS.has(nameOf(value["property"]) ?? "");
    if (isMockObject(value)) return true;
    if (
      value.type === "MemberExpression" &&
      namespaces.has(nameOf(value["object"]) ?? "")
    )
      return false;
    if (value.type === "Identifier" && namespaces.has(value["name"] as string))
      return true;
    // A name that is not a reference: a property read, or the key of an entry.
    const named: string | undefined =
      value["computed"] === true
        ? undefined
        : value.type === "MemberExpression"
          ? "property"
          : value.type === "Property" || value.type === "PropertyDefinition" || value.type === "MethodDefinition"
            ? "key"
            : undefined;
    return Object.entries(value).some(
      ([field, child]: [string, unknown]): boolean => field !== named && visit(child),
    );
  }
  return (objects.size !== 0 ||
    namespaces.size !== 0) &&
    visit(program["body"]);
}

function isNode(value: unknown): value is ISyntaxNode {
  return typeof value === "object" &&
    value !== null &&
    typeof (value as ISyntaxNode).type === "string";
}

function nameOf(value: unknown): string | undefined {
  if (!isNode(value)) return undefined;
  return (value.type === "Identifier"
    ? value["name"]
    : value["value"]) as string | undefined;
}
