import type { IArchetypePublishedExport } from "./IArchetypePublishedExport";
import type { IArchetypePublishedGraph } from "./IArchetypePublishedGraph";
import type { IArchetypeSources } from "./IArchetypeSources";
import type { ISourceModule } from "./ISourceModule";
import type { ISourceNode } from "./ISourceNode";
import type { ISourcePlace } from "./ISourcePlace";
import { createSourceLoader } from "./createSourceLoader";
import { createSourceTypes } from "./createSourceTypes";
import { declaredNames } from "./declaredNames";
import { describeArchetypeCall } from "./describeArchetypeCall";
import { findSourceName } from "./findSourceName";
import { indexArchetypeReaders } from "./indexArchetypeReaders";
import { resolveSourcePath } from "./resolveSourcePath";

/**
 * Lists everything the package publishes, without running any of it.
 *
 * It starts at every subpath of `package.json` and at the root, and follows
 * barrels, bridges, renamed exports and tables of producers. A call counts once
 * however many names reach it. The other names are its aliases.
 *
 * @param recorded Names whose readers must still be checked after an export moves.
 * @throws When a published subpath or a re-exported file does not exist.
 */
export function discoverPublishedArchetypes(
  sources: IArchetypeSources,
  recorded: readonly string[] = [],
): IArchetypePublishedGraph & { readonly readersOf: ReturnType<typeof indexArchetypeReaders> } {
  const load = createSourceLoader(sources);
  const types = createSourceTypes(load);
  const found: Map<string, IFound> = new Map();
  const bridges: Set<string> = new Set();
  for (const [subpath, path] of subpaths(sources))
    walk(path, [], (name, place, crossed) => {
      const key: string = `${place.module.path}#${nameOf(place.node)}`;
      const known: IFound = found.get(key) ??
        { place, names: new Set(), subpaths: new Set(), bridges: new Set() };
      found.set(key, known);
      known.names.add(name);
      known.subpaths.add(subpath);
      for (const bridge of crossed) {
        known.bridges.add(bridge);
        bridges.add(bridge);
      }
    });

  const aliases: Map<string, Set<string>> = new Map();
  for (const { place, names } of found.values())
    for (const name of names) collectAliases(name, place);

  const allReaderTargets: Set<string> = new Set([
    ...recorded,
    ...[...found.values()].flatMap(({ names }) => [...names]),
    ...[...aliases.values()].flatMap((set) => [...set]),
  ]);
  const readersOf = indexArchetypeReaders(sources.readers, allReaderTargets);
  const entries: IArchetypePublishedExport[] = [];
  const garments: Set<string> = new Set();
  for (const [key, each] of found) {
    const module: string = each.place.module.path.slice("src/".length);
    if (module.startsWith("primitives/garment/") || module.startsWith("templates/garments/")) {
      garments.add(module);
      continue;
    }
    const [exportName, ...others] = [...each.names].sort(
      (a, b) => Number(a.includes(".")) - Number(b.includes(".")) || order(a, b),
    ) as [string, ...string[]];
    const methods: (ICallable | null)[] = callables(each.place);
    for (const callable of methods.length === 0 ? [null] : methods) {
      const suffix: string = callable === null ? "" : `.${callable.name}`;
      const names = new Set<string>();
      for (const name of others) names.add(name + suffix);
      for (const name of aliases.get(key) ?? []) names.add(name + suffix);
      if (suffix !== "")
        for (const name of aliases.get(key + suffix) ?? []) names.add(name);
      const entryAliases = [...names].sort(order);
      entries.push({
        exportKind: kindOf(each.place.node),
        subpaths: [...each.subpaths].sort(order),
        bridges: [...each.bridges]
          .map((path) => path.slice("src/".length))
          .sort(order),
        aliases: entryAliases,
        ...describeArchetypeCall({
          load,
          types,
          readersOf,
          module,
          exportName,
          aliases: entryAliases,
          owner: each.place,
          method: callable,
          grouped: methods.length > 1,
        }),
      });
    }
  }
  return {
    readersOf,
    entries: entries.sort(
      (a, b) =>
        order(a.module, b.module) ||
        order(a.exportName, b.exportName) ||
        order(a.method ?? "", b.method ?? ""),
    ),
    garmentModules: [...garments].sort(order),
    bridgeModules: [...bridges]
      .map((path) => path.slice("src/".length))
      .sort(order),
  };

  function walk(
    path: string,
    crossed: readonly string[],
    visit: (name: string, place: ISourcePlace, crossed: readonly string[]) => void,
  ): void {
    const module: ISourceModule | null = load(path);
    if (module === null) throw new Error(`No published source at ${path}.`);
    const next = (statement: ISourceNode): [string, readonly string[]] => {
      const target: string | null = resolveSourcePath(
        (candidate) => load(candidate) !== null,
        path,
        (statement["source"] as ISourceNode)["value"] as string,
      );
      if (target === null)
        throw new Error(`${path} re-exports a source that does not exist.`);
      return [target, path.endsWith("/index.ts") ? crossed : [...crossed, path]];
    };
    for (const statement of module.body) {
      if (statement.type === "ExportAllDeclaration") {
        const prefix = statement["exported"] as ISourceNode | null;
        walk(...next(statement), (name, place, bridge) =>
          visit(prefix === null ? name : `${wordOf(prefix)}.${name}`, place, bridge));
      }
      if (statement.type !== "ExportNamedDeclaration") continue;
      const specifiers = statement["specifiers"] as ISourceNode[];
      if (specifiers.length > 0 && statement["source"] !== null) {
        const [target, bridge] = next(statement);
        walk(target, bridge, (name, place, inner) => {
          for (const each of specifiers)
            if (wordOf(each["local"]) === name)
              visit(wordOf(each["exported"]), place, inner);
        });
        continue;
      }
      for (const each of specifiers) {
        const place: ISourcePlace | null = findSourceName(
          load,
          each["local"] as ISourceNode,
          top(module, each),
        );
        if (place !== null) visit(wordOf(each["exported"]), place, crossed);
      }
      const declaration = statement["declaration"] as ISourceNode | null;
      if (declaration === null) continue;
      for (const [name, node] of declaredNames([declaration]))
        visit(name, top(module, module.declarations.get(name) ?? node), crossed);
    }
  }

  /** Names that a table of producers or of whole modules gives other calls. */
  function collectAliases(name: string, place: ISourcePlace): void {
    const add = (key: string, alias: string): void => {
      aliases.set(key, (aliases.get(key) ?? new Set()).add(alias));
    };
    const tables: [string, ISourcePlace][] =
      place.node.type === "TSModuleDeclaration"
        ? [...exportsOf(place)]
          .filter(([, node]) => node.type === "VariableDeclarator")
          .map(([key, node]) => [`${name}.${key}`, inside(place, node)])
        : place.node.type === "VariableDeclarator"
          ? [[name, place]]
          : [];
    for (const [table, row] of tables)
      for (const [key, entry] of types.entries(row)) {
        const target: ISourceNode = returned(entry.node);
        if (target.type === "Identifier") {
          const imported: ISourceModule.IImport | undefined =
            entry.module.imports.get(wordOf(target));
          if (imported?.name !== null || imported.path === null) continue;
          walk(imported.path, [], (member, each) =>
            add(
              `${each.module.path}#${nameOf(each.node)}`,
              `${table}.${key}.${member}`,
            ));
        } else if (target.type === "MemberExpression") {
          const owner: ISourcePlace | null = findSourceName(
            load,
            target["object"] as ISourceNode,
            entry,
          );
          if (owner?.node.type === "TSModuleDeclaration")
            add(
              `${owner.module.path}#${nameOf(owner.node)}.${wordOf(target["property"])}`,
              `${table}.${key}`,
            );
        }
      }
  }

  function callables(place: ISourcePlace): ICallable[] {
    if (place.node.type === "FunctionDeclaration")
      return [{ name: nameOf(place.node), place }];
    if (place.node.type !== "TSModuleDeclaration") return [];
    return [...exportsOf(place)].flatMap(([name, node]): ICallable[] => {
      const own: ISourcePlace = inside(place, node);
      if (node.type === "FunctionDeclaration") return [{ name, place: own }];
      if (node.type !== "VariableDeclarator" || node["init"] === null) return [];
      const value: ISourcePlace | null = types.value(own);
      return value !== null && FUNCTIONS.has(value.node.type)
        ? [
            {
              name,
              place: {
                ...value,
                node: {
                  ...value.node,
                  start:
                    value.module === place.module
                      ? node.start
                      : value.node.start,
                },
              },
            },
          ]
        : [];
    });
  }
}

/** One function that a namespace publishes. */
interface ICallable {
  name: string;
  place: ISourcePlace;
}

interface IFound {
  place: ISourcePlace;
  names: Set<string>;
  subpaths: Set<string>;
  bridges: Set<string>;
}

const FUNCTIONS: ReadonlySet<string> = new Set([
  "ArrowFunctionExpression",
  "FunctionDeclaration",
  "FunctionExpression",
]);

/** The root and each subpath that publishes types, with its source file. */
function subpaths(sources: IArchetypeSources): [string, string][] {
  const manifest = JSON.parse(sources.read("package.json") ?? "{}") as {
    publishConfig?: { exports?: Record<string, string | { types?: string }> };
  };
  return Object.entries(manifest.publishConfig?.exports ?? {}).flatMap(
    ([subpath, target]): [string, string][] =>
      typeof target === "string" || target.types === undefined
        ? []
        : [[
          subpath,
          target.types.replace(/^\.\/lib\//, "src/").replace(/\.d\.ts$/, ".ts"),
        ]],
  );
}

function top(module: ISourceModule, node: ISourceNode): ISourcePlace {
  return { node, module, block: null, bound: new Map() };
}

function blockOf(place: ISourcePlace): ISourceNode[] {
  return (place.node["body"] as ISourceNode)["body"] as ISourceNode[];
}

function exportsOf(place: ISourcePlace): ReadonlyMap<string, ISourceNode> {
  return declaredNames(
    blockOf(place).filter((node) => node.type === "ExportNamedDeclaration"),
  );
}

function inside(place: ISourcePlace, node: ISourceNode): ISourcePlace {
  return { ...place, node, block: declaredNames(blockOf(place)) };
}

/** What a getter or an arrow without statements gives, or the value itself. */
function returned(node: ISourceNode): ISourceNode {
  if (!FUNCTIONS.has(node.type)) return node;
  const body = node["body"] as ISourceNode;
  if (body.type !== "BlockStatement") return body;
  const last = (body["body"] as ISourceNode[]).at(-1);
  return last?.type === "ReturnStatement" && last["argument"] !== null
    ? (last["argument"] as ISourceNode)
    : node;
}

function kindOf(node: ISourceNode): IArchetypePublishedExport["exportKind"] {
  switch (node.type) {
    case "TSModuleDeclaration":
      return "namespace";
    case "FunctionDeclaration":
      return "function";
    case "VariableDeclarator":
      return "const";
    default:
      return "type";
  }
}

function nameOf(node: ISourceNode): string {
  return wordOf(node["id"]);
}

function wordOf(node: unknown): string {
  return String((node as ISourceNode)["name"] ?? (node as ISourceNode)["value"]);
}

function order(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
