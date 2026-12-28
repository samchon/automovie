import { parseAst } from "rolldown/parseAst";

import type { ISourceNode } from "./ISourceNode";

/**
 * Finds the files that name each export or its members by parsing each source
 * once with `rolldown/parseAst`.
 *
 * Comments are excluded by parsing. Resolved named/namespace imports, named and
 * star re-exports, local aliases, object destructuring, whitespace-separated
 * dot access, static bracket access, passed function references, and dynamic
 * registry reads are all indexed.
 *
 * @param readers Texts by path.
 * @param exportNames The exports (and dotted alias paths) to look for.
 * @returns A reader of the paths that name an export, in the order of `readers`.
 *   With a method, only `<export>.<method>` counts.
 */
export function indexArchetypeReaders(
  readers: ReadonlyMap<string, string>,
  exportNames: ReadonlySet<string>,
): (exportName: string, method: string | null) => readonly string[] {
  const index: Map<string, Set<string>> = new Map();
  const rootNames: Set<string> = new Set();
  for (const name of exportNames) {
    const dot: number = name.indexOf(".");
    rootNames.add(dot === -1 ? name : name.slice(0, dot));
  }

  const add = (key: string, path: string): void => {
    const paths: Set<string> = index.get(key) ?? new Set();
    index.set(key, paths.add(path));
  };

  for (const [path, text] of readers) {
    const blocks: readonly string[] = /\.(md|mdx)$/i.test(path)
      ? extractCodeBlocks(text)
      : [text];
    const lang: "ts" | "tsx" = path.endsWith(".tsx") ? "tsx" : "ts";
    for (const block of blocks) {
      let body: ISourceNode[];
      try {
        body = (parseAst(block, { lang }, path) as unknown as ISourceNode)[
          "body"
        ] as ISourceNode[];
      } catch (error) {
        if (/\.(md|mdx)$/i.test(path)) continue;
        throw error;
      }
      indexModule(body, path, exportNames, rootNames, add);
    }
  }

  return (exportName, method) => [
    ...(index.get(method === null ? exportName : `${exportName}.${method}`) ??
      []),
  ];
}

function extractCodeBlocks(markdown: string): string[] {
  const blocks: string[] = [];
  const pattern: RegExp = /```([a-zA-Z0-9_-]*)\r?\n([\s\S]*?)```/g;
  for (const match of markdown.matchAll(pattern)) {
    const tag: string = (match[1] ?? "").toLowerCase();
    if (
      tag === "" ||
      tag === "ts" ||
      tag === "tsx" ||
      tag === "typescript" ||
      tag === "js" ||
      tag === "jsx" ||
      tag === "javascript"
    )
      blocks.push(match[2] ?? "");
  }
  return blocks;
}

function indexModule(
  body: readonly ISourceNode[],
  path: string,
  exportNames: ReadonlySet<string>,
  rootNames: ReadonlySet<string>,
  add: (key: string, path: string) => void,
): void {
  /** Maps local identifier -> canonical export name (e.g. `Cart -> AutoMovieArchetypeCart`). */
  const localAliases: Map<string, string> = new Map();
  /** Local identifiers imported as namespaces (`import * as Archetypes from ...`). */
  const namespaceLocals: Set<string> = new Set();
  /** Local identifiers explicitly bound to a non-matching imported name. */
  const shadowedLocals: Set<string> = new Set();

  // Pass 1: collect top-level imports and re-exports.
  for (const statement of body) {
    if (statement.type === "ImportDeclaration") {
      for (const spec of (statement["specifiers"] ?? []) as ISourceNode[]) {
        if (spec.type === "ImportNamespaceSpecifier") {
          const local: string | null = wordOf(spec["local"]);
          if (local !== null) namespaceLocals.add(local);
          continue;
        }
        if (spec.type === "ImportSpecifier") {
          const imported: string | null = wordOf(spec["imported"]);
          const local: string | null = wordOf(spec["local"]);
          if (imported !== null && local !== null) {
            if (rootNames.has(imported)) {
              add(imported, path);
              localAliases.set(local, imported);
            } else if (local !== imported && rootNames.has(local)) {
              shadowedLocals.add(local);
            }
          }
        }
      }
      continue;
    }

    if (statement.type === "ExportNamedDeclaration") {
      const specifiers = (statement["specifiers"] ?? []) as ISourceNode[];
      const hasSource: boolean = statement["source"] !== null;
      for (const spec of specifiers) {
        const local: string | null = wordOf(spec["local"]);
        const exported: string | null = wordOf(spec["exported"]);
        if (hasSource) {
          if (local !== null && rootNames.has(local)) add(local, path);
          if (exported !== null && rootNames.has(exported)) add(exported, path);
        } else if (local !== null) {
          const resolved: string | null = resolveRootName(
            local,
            localAliases,
            shadowedLocals,
            rootNames,
          );
          if (resolved !== null) add(resolved, path);
          if (exported !== null && rootNames.has(exported)) add(exported, path);
        }
      }
      continue;
    }

    if (statement.type === "ExportAllDeclaration") {
      const exported: string | null = wordOf(statement["exported"]);
      if (exported !== null && rootNames.has(exported)) add(exported, path);
    }
  }

  // Track dynamic registry witness: reading AutoMovieArchetypeFamilies plus a dynamic `.create` access.
  let referencesRegistry: boolean = false;
  let accessesDynamicCreate: boolean = false;

  const recordChain = (chain: readonly string[]): void => {
    for (let i: number = 0; i < chain.length; i++) {
      const head: string = chain[i]!;
      if (head === "AutoMovieArchetypeFamilies") referencesRegistry = true;
      if (!rootNames.has(head)) continue;
      add(head, path);
      let joined: string = head;
      for (let j: number = i + 1; j < chain.length; j++) {
        joined = `${joined}.${chain[j]!}`;
        add(joined, path);
      }
    }
  };

  const resolveExprChain = (node: unknown): string[] | null => {
    if (typeof node !== "object" || node === null) return null;
    const expr = node as ISourceNode;
    switch (expr.type) {
      case "ChainExpression":
      case "ParenthesizedExpression":
      case "TSAsExpression":
      case "TSSatisfiesExpression":
      case "TSNonNullExpression":
        return resolveExprChain(expr["expression"]);
      case "Identifier": {
        const name: string | null = wordOf(expr);
        if (name === null) return null;
        if (namespaceLocals.has(name)) return [name];
        const resolved: string | null = resolveRootName(
          name,
          localAliases,
          shadowedLocals,
          rootNames,
        );
        return resolved === null ? null : [resolved];
      }
      case "MemberExpression": {
        const prop: string | null = memberPropertyName(expr);
        if (prop === null) return null;
        const base: string[] | null = resolveExprChain(expr["object"]);
        if (base === null) return null;
        return [...base, prop];
      }
      default:
        return null;
    }
  };

  const bindPattern = (pattern: ISourceNode, targetChain: readonly string[]): void => {
    if (pattern.type === "Identifier") {
      const local: string | null = wordOf(pattern);
      if (local === null) return;
      const effective: readonly string[] =
        targetChain.length > 0 && namespaceLocals.has(targetChain[0]!)
          ? targetChain.slice(1)
          : targetChain;
      if (effective.length === 1 && rootNames.has(effective[0]!)) {
        localAliases.set(local, effective[0]!);
        add(effective[0]!, path);
      } else if (effective.length > 1) {
        recordChain(effective);
      }
      return;
    }
    if (pattern.type === "ObjectPattern") {
      for (const prop of (pattern["properties"] ?? []) as ISourceNode[]) {
        if (prop.type !== "Property") continue;
        const key: string | null = propertyKeyName(prop);
        if (key === null) continue;
        const nextChain: readonly string[] = [...targetChain, key];
        const effective: readonly string[] =
          nextChain.length > 0 && namespaceLocals.has(nextChain[0]!)
            ? nextChain.slice(1)
            : nextChain;
        recordChain(effective);
        if (prop["value"] !== undefined && prop["value"] !== null)
          bindPattern(prop["value"] as ISourceNode, nextChain);
      }
    }
  };

  const walk = (value: unknown, parent: ISourceNode | null, field: string | null): void => {
    if (Array.isArray(value)) {
      for (const child of value) walk(child, parent, field);
      return;
    }
    if (typeof value !== "object" || value === null) return;
    const node = value as ISourceNode;
    if (typeof node.type !== "string") return;

    // Skip import/export specifier AST nodes already processed in Pass 1.
    if (node.type === "ImportDeclaration") return;

    if (node.type === "VariableDeclarator") {
      const initChain: string[] | null = resolveExprChain(node["init"]);
      if (initChain !== null) {
        const effective: readonly string[] =
          initChain.length > 0 && namespaceLocals.has(initChain[0]!)
            ? initChain.slice(1)
            : initChain;
        recordChain(effective);
        if (node["id"] !== undefined && node["id"] !== null)
          bindPattern(node["id"] as ISourceNode, initChain);
      }
      walk(node["init"], node, "init");
      return;
    }

    if (node.type === "MemberExpression") {
      const prop: string | null = memberPropertyName(node);
      if (prop === "create") accessesDynamicCreate = true;
      const chain: string[] | null = resolveExprChain(node);
      if (chain !== null) {
        const effective: readonly string[] =
          chain.length > 0 && namespaceLocals.has(chain[0]!)
            ? chain.slice(1)
            : chain;
        recordChain(effective);
      }
      // Still walk object and computed property expressions for nested calls.
      walk(node["object"], node, "object");
      if (node["computed"] === true) walk(node["property"], node, "property");
      return;
    }

    if (node.type === "TSQualifiedName") {
      const left: string | null = qualifiedRoot(node["left"]);
      if (left !== null) {
        const resolved: string | null = resolveRootName(
          left,
          localAliases,
          shadowedLocals,
          rootNames,
        );
        if (resolved !== null) add(resolved, path);
      }
      return;
    }

    if (node.type === "Identifier") {
      if (isNonReferenceIdentifier(parent, field)) return;
      const name: string | null = wordOf(node);
      if (name === null) return;
      if (name === "AutoMovieArchetypeFamilies") referencesRegistry = true;
      const resolved: string | null = resolveRootName(
        name,
        localAliases,
        shadowedLocals,
        rootNames,
      );
      if (resolved !== null) add(resolved, path);
      return;
    }

    for (const [key, child] of Object.entries(node)) {
      if (key === "type" || key === "start" || key === "end") continue;
      walk(child, node, key);
    }
  };

  walk(body, null, null);

  if (
    referencesRegistry &&
    accessesDynamicCreate &&
    exportNames.has("AutoMovieArchetypeFamilies")
  ) {
    add("AutoMovieArchetypeFamilies.create", path);
  }
}

function resolveRootName(
  local: string,
  localAliases: ReadonlyMap<string, string>,
  shadowedLocals: ReadonlySet<string>,
  rootNames: ReadonlySet<string>,
): string | null {
  const mapped: string | undefined = localAliases.get(local);
  if (mapped !== undefined) return mapped;
  if (shadowedLocals.has(local)) return null;
  return rootNames.has(local) ? local : null;
}

function isNonReferenceIdentifier(
  parent: ISourceNode | null,
  field: string | null,
): boolean {
  if (parent === null || field === null) return false;
  if (parent.type === "MemberExpression" && field === "property" && parent["computed"] !== true)
    return true;
  if (parent.type === "Property" && field === "key" && parent["computed"] !== true)
    return true;
  if (parent.type === "TSPropertySignature" && field === "key" && parent["computed"] !== true)
    return true;
  if (parent.type === "MethodDefinition" && field === "key" && parent["computed"] !== true)
    return true;
  if (parent.type === "PropertyDefinition" && field === "key" && parent["computed"] !== true)
    return true;
  if (
    (parent.type === "FunctionDeclaration" ||
      parent.type === "TSModuleDeclaration" ||
      parent.type === "TSInterfaceDeclaration" ||
      parent.type === "TSTypeAliasDeclaration" ||
      parent.type === "ClassDeclaration" ||
      parent.type === "VariableDeclarator") &&
    field === "id"
  )
    return true;
  return false;
}

function memberPropertyName(node: ISourceNode): string | null {
  const prop = node["property"] as ISourceNode | undefined;
  if (prop === undefined) return null;
  if (node["computed"] !== true) return wordOf(prop);
  return staticLiteralText(prop);
}

function propertyKeyName(prop: ISourceNode): string | null {
  const key = prop["key"] as ISourceNode | undefined;
  if (key === undefined) return null;
  if (prop["computed"] !== true) return wordOf(key) ?? staticLiteralText(key);
  return staticLiteralText(key);
}

function staticLiteralText(node: ISourceNode): string | null {
  if (node.type === "Literal" && typeof node["value"] === "string")
    return node["value"];
  if (node.type === "TemplateLiteral") {
    const expressions = (node["expressions"] ?? []) as ISourceNode[];
    if (expressions.length === 0) {
      const quasis = node["quasis"] as { value: { cooked: string } }[];
      return quasis[0]?.value.cooked ?? null;
    }
  }
  return null;
}

function qualifiedRoot(node: unknown): string | null {
  if (typeof node !== "object" || node === null) return null;
  const current = node as ISourceNode;
  if (current.type === "Identifier") return wordOf(current);
  if (current.type === "TSQualifiedName") return qualifiedRoot(current["left"]);
  return null;
}

function wordOf(node: unknown): string | null {
  if (typeof node !== "object" || node === null) return null;
  const record = node as ISourceNode;
  if (typeof record["name"] === "string") return record["name"];
  if (typeof record["value"] === "string") return record["value"];
  return null;
}
