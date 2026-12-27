import type { ISourceNode } from "./ISourceNode";

/**
 * Declarations of a statement list by name. A variable is listed by its
 * declarator, and an exported declaration by the declaration itself.
 */
export function declaredNames(
  statements: readonly ISourceNode[],
): ReadonlyMap<string, ISourceNode> {
  const names: Map<string, ISourceNode> = new Map();
  for (const statement of statements) {
    const node: ISourceNode | null =
      statement.type === "ExportNamedDeclaration"
        ? (statement["declaration"] as ISourceNode | null)
        : statement;
    if (node === null) continue;
    if (node.type === "VariableDeclaration") {
      for (const variable of node["declarations"] as ISourceNode[]) {
        const id = variable["id"] as ISourceNode;
        if (id.type === "Identifier") names.set(id["name"] as string, variable);
      }
      continue;
    }
    const id = node["id"] as ISourceNode | null | undefined;
    if (id?.type !== "Identifier") continue;
    const name = id["name"] as string;
    // A namespace merged with a type of the same name holds the operations, and
    // the last signature of an overloaded function takes what all of them take.
    if (node.type === "TSModuleDeclaration" || !names.has(name))
      names.set(name, node);
    else if (names.get(name)!.type === "TSDeclareFunction")
      names.set(name, { ...node, start: names.get(name)!.start });
  }
  return names;
}
