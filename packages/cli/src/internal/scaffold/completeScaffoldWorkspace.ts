import type { Document, YAMLMap, YAMLSeq } from "yaml";

import type { IWorkspaceSource } from "./IWorkspaceSource";
import { assertMemberPath } from "./assertMemberPath";
import { readWorkspacePatterns } from "./readWorkspacePatterns";
import { selectMemberPattern } from "./selectMemberPattern";

/**
 * Complete missing pnpm catalogs, and list a member no pattern covers, while
 * keeping the existing workspace settings.
 *
 * `yaml` loads on the first completed workspace, not with the package, so a
 * caller that only checks a name or an instruction path never loads it.
 *
 * @param catalogs The entries each catalog needs. The names in `automovie` are
 *   the SDK's packages.
 * @param findSiblings Find the packages beside the local packages of these
 *   specifiers, by name. Called only when an SDK entry is missing and no
 *   override owns it.
 */
export function completeScaffoldWorkspace(
  source: string,
  catalogs: Readonly<Record<string, Readonly<Record<string, string>>>>,
  findSiblings: (
    specifiers: readonly string[],
  ) => ReadonlyMap<string, string>,
  member?: string,
  prepared?: IWorkspaceSource,
): string {
  const yaml: typeof import("yaml") = require("yaml");
  const document: Document = prepared?.document ?? yaml.parseDocument(source, { merge: true });
  if (document.errors.length) throw document.errors[0];
  const root: Map<string, unknown> = prepared?.root ?? mapping(
    document.toJS({ mapAsMap: true }),
    "pnpm-workspace.yaml",
  );
  const current: Map<string, unknown> = mapping(
    root.get("catalogs"),
    "catalogs",
  );
  const sdk: Map<string, unknown> = mapping(
    current.get("automovie"),
    "catalogs.automovie",
  );
  const overrides: Map<string, unknown> = mapping(
    root.get("overrides"),
    "overrides",
  );
  let siblings: ReadonlyMap<string, string> | undefined;

  // pnpm reads the default catalog from a top-level `catalog` or from
  // `catalogs.default` and refuses both, so complete the one the file uses.
  const topLevelDefault: boolean = root.has("catalog");
  let changed: boolean = false;
  let catalogsIsolated: boolean = false;
  if (member !== undefined) {
    assertMemberPath(member);
    const patterns: readonly string[] = prepared?.patterns ?? readWorkspacePatterns(
      root.get("packages"),
    );
    const pattern: string | null = selectMemberPattern(patterns, member);
    if (pattern !== null) {
      const list: unknown = document.getIn(["packages"], true);
      if (yaml.isSeq(list) && !list.anchor) list.add(pattern);
      else {
        if (yaml.isSeq(list)) detachAliases(yaml, document, list, patterns);
        document.setIn(
          ["packages"],
          document.createNode([...patterns, pattern]),
        );
      }
      changed = true;
    }
  }
  for (const [catalog, dependencies] of Object.entries(catalogs)) {
    const keys: string[] =
      catalog === "default" && topLevelDefault
        ? ["catalog"]
        : ["catalogs", catalog];
    const entries: Map<string, unknown> = mapping(
      keys.length === 1 ? root.get("catalog") : current.get(catalog),
      keys.join("."),
    );
    const missing: [string, string][] = Object.entries(dependencies).filter(
      ([name]) => !entries.has(name),
    );
    if (missing.length === 0) continue;
    if (keys.length === 2 && !catalogsIsolated) {
      isolateMapping(yaml, document, ["catalogs"], current);
      catalogsIsolated = true;
    }
    isolateMapping(yaml, document, keys, entries);
    for (const [name, range] of missing) {
      const link: string | undefined =
        catalog === "automovie" && !overrides.has(name)
          ? (siblings ??= resolveSiblings()).get(name)
          : undefined;
      document.setIn([...keys, name], link ?? range);
    }
    changed = true;
  }
  return changed ? document.toString() : source;

  function resolveSiblings(): ReadonlyMap<string, string> {
    const packages = catalogs.automovie ?? {};
    const specifiers: string[] = [];
    for (const [name, value] of new Map([...sdk, ...overrides]))
      if (Object.hasOwn(packages, name) && typeof value === "string")
        specifiers.push(value);
    return findSiblings(specifiers);
  }
}

/**
 * Give this path its own entries, preserving the old values at other uses of
 * its anchor.
 */
function isolateMapping(
  yaml: typeof import("yaml"),
  document: Document,
  keys: string[],
  values: Map<string, unknown>,
): void {
  const node: unknown = document.getIn(keys, true);
  if (!yaml.isMap(node)) {
    document.setIn(keys, document.createNode(values));
    return;
  }
  detachAliases(yaml, document, node, values);
}

/** Replace every alias of a node by a copy of the values it holds now. */
function detachAliases(
  yaml: typeof import("yaml"),
  document: Document,
  node: YAMLMap | YAMLSeq,
  values: unknown,
): void {
  if (node.anchor)
    yaml.visit(document, {
      Alias: (_key, alias) => {
        if (alias.resolve(document) === node)
          return document.createNode(values, { aliasDuplicateObjects: false });
      },
    });
}

/**
 * Read an optional YAML mapping, refusing malformed pnpm settings before edits.
 */
function mapping(value: unknown, key: string): Map<string, unknown> {
  if (value === undefined || value === null) return new Map();
  if (value instanceof Map) return value;
  throw new Error(`${key} must be a mapping in pnpm-workspace.yaml`);
}
