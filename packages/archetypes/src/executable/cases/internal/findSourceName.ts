import type { ISourceModule } from "./ISourceModule";
import type { ISourceNode } from "./ISourceNode";
import type { ISourcePlace } from "./ISourcePlace";
import { declaredNames } from "./declaredNames";
import { resolveSourcePath } from "./resolveSourcePath";

/**
 * Finds what a possibly qualified name declares, through imports and re-exports.
 *
 * @param load Gives a parsed file, or `null` where there is none.
 * @param name Identifier, qualified name or member expression.
 * @param from Where the name is written.
 * @returns The declaration in its own scope, or `null` outside the package.
 */
export function findSourceName(
  load: (path: string) => ISourceModule | null,
  name: ISourceNode,
  from: ISourcePlace,
): ISourcePlace | null {
  if (name.type === "Identifier") {
    const text = name["name"] as string;
    const bound: ISourcePlace | undefined = from.bound.get(text);
    if (bound !== undefined) return bound;
    const own: ISourceNode | undefined = from.block?.get(text);
    if (own !== undefined) return { ...from, node: own, bound: new Map() };
    const top: ISourceNode | undefined = from.module.declarations.get(text);
    if (top !== undefined)
      return { node: top, module: from.module, block: null, bound: new Map() };
    const imported: ISourceModule.IImport | undefined =
      from.module.imports.get(text);
    return imported === undefined ||
      imported.path === null ||
      imported.name === null
      ? null
      : exported(imported.path, imported.name);
  }
  const [left, right] = name.type === "TSQualifiedName"
    ? [name["left"], name["right"]]
    : name.type === "MemberExpression" && name["computed"] !== true
      ? [name["object"], name["property"]]
      : [null, null];
  if (left === null) return null;
  const owner: ISourcePlace | null = findSourceName(
    load,
    left as ISourceNode,
    from,
  );
  if (owner?.node.type !== "TSModuleDeclaration") return null;
  const block: ReadonlyMap<string, ISourceNode> = declaredNames(
    (owner.node["body"] as ISourceNode)["body"] as ISourceNode[],
  );
  const node: ISourceNode | undefined = block.get(
    (right as ISourceNode)["name"] as string,
  );
  return node === undefined
    ? null
    : { node, module: owner.module, block, bound: new Map() };

  function exported(path: string, wanted: string): ISourcePlace | null {
    const module: ISourceModule | null = load(path);
    if (module === null) return null;
    const node: ISourceNode | undefined = module.declarations.get(wanted);
    if (node !== undefined)
      return { node, module, block: null, bound: new Map() };
    const source = (statement: ISourceNode): string | null =>
      relative(module, statement);
    for (const statement of module.body) {
      if (statement.type === "ExportAllDeclaration") {
        const target: string | null = source(statement);
        const found: ISourcePlace | null =
          target === null ? null : exported(target, wanted);
        if (found !== null) return found;
      }
      if (
        statement.type !== "ExportNamedDeclaration" ||
        statement["source"] === null
      )
        continue;
      for (const specifier of statement["specifiers"] as ISourceNode[]) {
        const target: string | null = source(statement);
        if (
          target !== null &&
          (specifier["exported"] as ISourceNode)["name"] === wanted
        )
          return exported(
            target,
            (specifier["local"] as ISourceNode)["name"] as string,
          );
      }
    }
    return null;
  }

  function relative(module: ISourceModule, statement: ISourceNode): string | null {
    return resolveSourcePath(
      (path) => load(path) !== null,
      module.path,
      (statement["source"] as ISourceNode)["value"] as string,
    );
  }
}
