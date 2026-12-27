import { parseAst } from "rolldown/parseAst";

import type { IArchetypeSources } from "./IArchetypeSources";
import type { ISourceModule } from "./ISourceModule";
import type { ISourceNode } from "./ISourceNode";
import { declaredNames } from "./declaredNames";
import { resolveSourcePath } from "./resolveSourcePath";

/**
 * Parses files of the package on demand, each at most once.
 *
 * @returns A reader that gives `null` for a path without a file.
 */
export function createSourceLoader(
  sources: Pick<IArchetypeSources, "read">,
): (path: string) => ISourceModule | null {
  const loaded: Map<string, ISourceModule | null> = new Map();

  function parse(path: string): ISourceModule | null {
    const text: string | undefined = sources.read(path);
    if (text === undefined) return null;
    const body = (parseAst(text, { lang: "ts" }, path) as unknown as ISourceNode)[
      "body"
    ] as ISourceNode[];
    const imports: Map<string, ISourceModule.IImport> = new Map();
    for (const statement of body) {
      if (statement.type !== "ImportDeclaration") continue;
      const target: string | null = resolveSourcePath(
        (candidate) => sources.read(candidate) !== undefined,
        path,
        (statement["source"] as ISourceNode)["value"] as string,
      );
      for (const specifier of statement["specifiers"] as ISourceNode[]) {
        const imported = specifier["imported"] as ISourceNode | undefined;
        imports.set((specifier["local"] as ISourceNode)["name"] as string, {
          path: target,
          name:
            imported === undefined
              ? null
              : ((imported["name"] ?? imported["value"]) as string),
          typeOnly:
            statement["importKind"] === "type" ||
            specifier["importKind"] === "type",
        });
      }
    }
    return { path, text, body, imports, declarations: declaredNames(body) };
  }

  return (path) => {
    const known: ISourceModule | null | undefined = loaded.get(path);
    if (known !== undefined) return known;
    const parsed: ISourceModule | null = parse(path);
    loaded.set(path, parsed);
    return parsed;
  };
}
