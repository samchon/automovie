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
    const paths = index.get(key);
    if (paths === undefined) index.set(key, new Set([path]));
    else paths.add(path);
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
  // An empty path denotes a namespace. A null binding hides any outer name.
  type Chain = readonly string[] | null;
  const scopes: Map<string, Chain>[] = [new Map()];
  const resolve = (name: string): Chain => {
    for (let i = scopes.length - 1; i >= 0; i--) {
      const binding = scopes[i]!.get(name);
      if (binding !== undefined) return binding;
    }
    return rootNames.has(name) ? [name] : null;
  };

  // Pass 1: collect top-level imports and re-exports.
  for (const statement of body) {
    if (statement.type === "ImportDeclaration") {
      for (const spec of (statement["specifiers"] ?? []) as ISourceNode[]) {
        const local = wordOf(spec["local"]);
        if (local === null) continue;
        const imported = wordOf(spec["imported"]);
        if (spec.type === "ImportNamespaceSpecifier") scopes[0]!.set(local, []);
        else if (imported !== null && rootNames.has(imported)) {
          add(imported, path);
          scopes[0]!.set(local, [imported]);
        } else scopes[0]!.set(local, null);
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
          const root = resolve(local)?.[0];
          if (root !== undefined) add(root, path);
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

  // recordChain already indexes every prefix. Descend through static members
  // once, visiting side expressions only when reading the declaration.
  const resolveExprChain = (node: unknown, read = false): Chain => {
    let expr = node as ISourceNode | null | undefined;
    let suffix: string[] | undefined;
    while (expr !== null && expr !== undefined) {
      switch (expr.type) {
        case "ChainExpression":
        case "ParenthesizedExpression":
        case "TSAsExpression":
        case "TSSatisfiesExpression":
        case "TSNonNullExpression":
          if (read) walk(expr["typeAnnotation"], expr, "typeAnnotation");
          expr = expr["expression"] as ISourceNode;
          break;
        case "Identifier": {
          const name = wordOf(expr);
          const base = name === null ? null : resolve(name);
          if (base === null || suffix === undefined) return base;
          return base.concat(suffix.reverse());
        }
        case "TSQualifiedName":
        case "MemberExpression": {
          const qualified = expr.type === "TSQualifiedName";
          const prop = qualified ? wordOf(expr["right"]) : memberPropertyName(expr);
          if (prop === null) {
            if (read && !qualified) {
              walk(expr["object"], expr, "object");
              if (expr["computed"] === true) walk(expr["property"], expr, "property");
            }
            return null;
          }
          if (read && !qualified && prop === "create") accessesDynamicCreate = true;
          (suffix ??= []).push(prop);
          expr = expr[qualified ? "left" : "object"] as ISourceNode;
          break;
        }
        default:
          if (read) walk(expr, null, null);
          return null;
      }
    }
    return null;
  };

  // Declare all names before reading a scope. Visit expression children of
  // patterns only at their declaration site, never during this first pass.
  const bind = (value: unknown, chain: Chain, read: boolean): void => {
    if (value === null || value === undefined) return;
    const node = value as ISourceNode;
    if (read) walk(node["typeAnnotation"], node, "typeAnnotation");
    switch (node.type) {
      case "Identifier": {
        const local = wordOf(node);
        if (local !== null) scopes[scopes.length - 1]!.set(local, chain);
        break;
      }
      case "AssignmentPattern":
        if (read) walk(node["right"], node, "right");
        bind(node["left"], chain, read);
        break;
      case "ObjectPattern":
        for (const prop of node["properties"] as ISourceNode[]) {
          if (prop.type === "RestElement") {
            bind(prop, null, read);
            continue;
          }
          if (read && prop["computed"] === true) walk(prop["key"], prop, "key");
          const key = chain === null ? null : propertyKeyName(prop);
          const next: Chain = chain === null || key === null ? null : [...chain, key];
          if (next !== null) recordChain(next);
          bind(prop["value"], next, read);
        }
        break;
      case "ArrayPattern":
        for (const element of node["elements"] as ISourceNode[])
          bind(element, null, read);
        break;
      case "RestElement":
        bind(node["argument"], null, read);
        break;
      case "TSParameterProperty":
        bind(node["parameter"], null, read);
        break;
    }
  };

  const declare = (statement: ISourceNode): void => {
    if (statement.type === "VariableDeclaration") {
      for (const item of statement["declarations"] as ISourceNode[])
        bind(item["id"], null, false);
    } else if (statement.type === "FunctionDeclaration" || statement.type === "ClassDeclaration")
      bind(statement["id"], null, false);
    else if (statement.type === "ExportNamedDeclaration" || statement.type === "ExportDefaultDeclaration") {
      const declaration = statement["declaration"] as ISourceNode | null | undefined;
      if (declaration !== null && declaration !== undefined) declare(declaration);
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
      bind(node["id"], resolveExprChain(node["init"]), true);
      walk(node["init"], node, "init");
      return;
    }

    if (node.type === "MemberExpression" || node.type === "TSQualifiedName") {
      const chain = resolveExprChain(node, true);
      if (chain !== null) recordChain(chain);
      return;
    }

    if (node.type === "Identifier") {
      walk(node["typeAnnotation"], node, "typeAnnotation");
      if (isNonReferenceIdentifier(parent, field)) return;
      const name: string | null = wordOf(node);
      if (name === null) return;
      const chain = resolve(name);
      if (chain !== null) recordChain(chain);
      return;
    }

    const fn = node.type === "FunctionDeclaration" ||
      node.type === "ArrowFunctionExpression" || node.type === "FunctionExpression";
    const block = node.type === "BlockStatement" || node.type === "TSModuleBlock";
    const loop = node.type === "ForStatement" || node.type === "ForOfStatement" ||
      node.type === "ForInStatement";
    const caught = node.type === "CatchClause";
    const scoped = fn || block || loop || caught;
    if (scoped) scopes.push(new Map());
    if (fn) {
      bind(node["id"], null, false);
      const params = node["params"] as ISourceNode[];
      for (const param of params) bind(param, null, false);
      for (const param of params) bind(param, null, true);
    } else if (block) {
      for (const statement of node["body"] as ISourceNode[]) declare(statement);
    } else if (loop) {
      const init = (node["init"] ?? node["left"]) as ISourceNode | undefined;
      if (init !== undefined) declare(init);
    } else if (caught) bind(node["param"], null, true);

    for (const [key, child] of Object.entries(node)) {
      if (key === "type" || key === "start" || key === "end") continue;
      if ((fn && (key === "params" || key === "id")) || (caught && key === "param")) continue;
      walk(child, node, key);
    }
    if (scoped) scopes.pop();
  };

  for (const statement of body) declare(statement);
  walk(body, null, null);

  if (
    referencesRegistry &&
    accessesDynamicCreate &&
    exportNames.has("AutoMovieArchetypeFamilies")
  ) {
    add("AutoMovieArchetypeFamilies.create", path);
  }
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

function wordOf(node: unknown): string | null {
  if (typeof node !== "object" || node === null) return null;
  const record = node as ISourceNode;
  if (typeof record["name"] === "string") return record["name"];
  if (typeof record["value"] === "string") return record["value"];
  return null;
}
