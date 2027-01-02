import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "vitest";

const SRC: string = path.resolve(__dirname, "..");
const PACKAGE_ROOT: string = path.resolve(__dirname, "../..");

interface IImport {
  readonly specifier: string;
  readonly typeOnly: boolean;
  readonly names: readonly { readonly imported: string; readonly local: string; readonly typeOnly: boolean }[];
  readonly namespaces: readonly string[];
}

function collectFiles(root: string): string[] {
  const found: string[] = [];
  if (!fs.existsSync(root)) return found;
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const target = path.join(root, entry.name);
    if (entry.isDirectory()) found.push(...collectFiles(target));
    else if (entry.isFile() && entry.name.endsWith(".ts")) found.push(target);
  }
  return found.sort();
}

function relative(file: string): string {
  return path.relative(SRC, file).replaceAll("\\", "/");
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

function parseClause(clause: string): Pick<IImport, "names" | "namespaces" | "typeOnly"> {
  const names: { imported: string; local: string; typeOnly: boolean }[] = [];
  const namespaces: string[] = [];
  const namespace = /\*\s+as\s+(\w+)/u.exec(clause);
  if (namespace) namespaces.push(namespace[1]!);
  const braces = /\{([\s\S]*?)\}/u.exec(clause);
  let allType = true;
  if (braces) {
    for (const raw of braces[1]!.split(",")) {
      const item = raw.trim();
      if (!item) continue;
      const typeOnly = /^type\s+/u.test(item);
      if (!typeOnly) allType = false;
      const cleaned = item.replace(/^type\s+/u, "");
      const parts = /^([A-Za-z_$][\w$]*)(?:\s+as\s+([A-Za-z_$][\w$]*))?$/u.exec(cleaned);
      if (!parts) continue;
      names.push({ imported: parts[1]!, local: parts[2] ?? parts[1]!, typeOnly });
    }
  }
  const trimmed = clause.trim();
  const hasDefault = /^[A-Za-z_$][\w$]*/u.test(trimmed) && !trimmed.startsWith("{") && !trimmed.startsWith("*");
  const typeOnly = names.length > 0 && allType && namespaces.length === 0 && !hasDefault;
  return { names, namespaces, typeOnly };
}

function parseImports(source: string): IImport[] {
  const text = stripComments(source);
  const found: IImport[] = [];
  for (const match of text.matchAll(/\bimport\s+(type\s+)?([\s\S]*?)\s+from\s+["']([^"']+)["']\s*;?/gu)) {
    const prefix = match[1] !== undefined;
    const clause = parseClause(match[2]!);
    found.push({
      specifier: match[3]!,
      typeOnly: prefix || clause.typeOnly,
      names: clause.names.map((item) => ({ ...item, typeOnly: item.typeOnly || prefix })),
      namespaces: clause.namespaces,
    });
  }
  for (const match of text.matchAll(/\bexport\s+(type\s+)?([\s\S]*?)\s+from\s+["']([^"']+)["']\s*;?/gu)) {
    const prefix = match[1] !== undefined;
    const clause = parseClause(match[2]!);
    found.push({
      specifier: match[3]!,
      typeOnly: prefix || clause.typeOnly,
      names: clause.names.map((item) => ({ ...item, typeOnly: item.typeOnly || prefix })),
      namespaces: clause.namespaces,
    });
  }
  for (const match of text.matchAll(/\bimport\s+["']([^"']+)["']\s*;?/gu)) {
    found.push({ specifier: match[1]!, typeOnly: false, names: [], namespaces: [] });
  }
  for (const match of text.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/gu)) {
    found.push({ specifier: match[1]!, typeOnly: false, names: [], namespaces: [] });
  }
  return found;
}

function resolveSpecifier(from: string, specifier: string, files: ReadonlyMap<string, string>): string | undefined {
  if (!specifier.startsWith(".")) return undefined;
  const base = path.posix.normalize(path.posix.join(path.posix.dirname(from), specifier));
  for (const candidate of [base, `${base}.ts`, `${base}/index.ts`]) {
    if (files.has(candidate)) return candidate;
  }
  return undefined;
}

function exportedFunctions(source: string): string[] {
  return [...stripComments(source).matchAll(/\bexport\s+function\s+([A-Za-z_$][\w$]*)/gu)]
    .map((match) => match[1]!);
}

function isTest(file: string): boolean {
  return /\.test\.tsx?$/u.test(file);
}

function isPublicModule(file: string): boolean {
  return (file.startsWith("primitives/") || file.startsWith("templates/")) &&
    !file.endsWith("/index.ts") && !isTest(file);
}

function layerOf(file: string): "primitives" | "templates" | undefined {
  if (file.startsWith("primitives/") || file.startsWith("internal/primitives/")) return "primitives";
  if (file.startsWith("templates/") || file.startsWith("internal/templates/")) return "templates";
  return undefined;
}

function internalRoot(layer: "primitives" | "templates"): string {
  return layer === "primitives" ? "internal/primitives/" : "internal/templates/";
}

function publicRoot(layer: "primitives" | "templates"): string {
  return layer === "primitives" ? "primitives/" : "templates/";
}

interface IBuilder {
  readonly id: string;
  readonly layer: "primitives" | "templates";
  readonly publicFile: string;
  readonly impls: Set<string>;
  readonly slugs: Set<string>;
}

interface IBoundaryResult {
  readonly violations: readonly string[];
  readonly runtimeCycles: readonly string[];
  readonly typeCycles: readonly string[];
  readonly unreachable: readonly string[];
}

function inspect(
  files: ReadonlyMap<string, string>,
  options: { readonly reachability?: boolean; readonly boundaries?: boolean } = {},
): IBoundaryResult {
  const imports = new Map<string, IImport[]>();
  for (const [file, source] of files) imports.set(file, parseImports(source));
  const resolve = (from: string, specifier: string): string | undefined => resolveSpecifier(from, specifier, files);
  const violations: string[] = [];
  const owners = new Map<string, Set<string>>();
  const builders: IBuilder[] = [];

  if (options.boundaries !== false) {
    for (const file of files.keys()) {
      if (!isPublicModule(file)) continue;
      const layer = layerOf(file);
      if (!layer) continue;
      const source = stripComments(files.get(file)!);
      const ownImports = imports.get(file) ?? [];
      const impls = new Set<string>();
      const slugs = new Set<string>();
      for (const item of ownImports) {
        const target = resolve(file, item.specifier);
        if (!target || !target.startsWith(internalRoot(layer))) continue;
        for (const name of item.names) {
          if (!exportedFunctions(files.get(target)!).includes(name.imported)) continue;
          if (!new RegExp(`\\b${name.local}\\s*\\(`, "u").test(source)) continue;
          impls.add(target);
          const rest = target.slice(internalRoot(layer).length);
          const slash = rest.indexOf("/");
          if (slash !== -1) slugs.add(rest.slice(0, slash));
          const ownerSet = owners.get(target) ?? new Set<string>();
          ownerSet.add(file);
          owners.set(target, ownerSet);
        }
      }
      if (slugs.size === 0) {
        const basename = path.posix.basename(file, ".ts").replace(/^AutoMovieArchetype/u, "");
        const derived = basename.replace(/([a-z0-9])([A-Z])/gu, "$1-$2").toLowerCase();
        for (const item of ownImports) {
          const target = resolve(file, item.specifier);
          if (!target || !target.startsWith(internalRoot(layer))) continue;
          const rest = target.slice(internalRoot(layer).length);
          const slash = rest.indexOf("/");
          if (slash !== -1 && rest.slice(0, slash) === derived) slugs.add(derived);
        }
      }
      builders.push({ id: file, layer, publicFile: file, impls, slugs });
    }

    const checkImport = (builder: IBuilder, from: string, item: IImport): void => {
      if (!item.specifier.startsWith(".")) {
        if (item.specifier !== "@automovie/interface") {
          violations.push(`${from}: disallowed package ${item.specifier}`);
        }
        return;
      }
      const target = resolve(from, item.specifier);
      if (!target) {
        violations.push(`${from}: unresolved ${item.specifier}`);
        return;
      }
      const targetLayer = layerOf(target);
      const targetPublic = isPublicModule(target) ||
        (target.endsWith("/index.ts") && target.startsWith(publicRoot(builder.layer)));
      if (targetPublic) {
        if (targetLayer === "templates" && builder.layer === "primitives") {
          violations.push(`${from}: primitive reaches template ${target}`);
        }
        return;
      }
      const root = internalRoot(builder.layer);
      if (!target.startsWith(root)) {
        violations.push(`${from}: disallowed target ${target}`);
        return;
      }
      const ownerSet = owners.get(target);
      if (ownerSet !== undefined && !ownerSet.has(builder.id)) {
        violations.push(`${from}: calls private implementation of another builder ${target}`);
        return;
      }
      if (builder.impls.has(target)) return;
      const rest = target.slice(root.length);
      const slash = rest.indexOf("/");
      if (slash === -1) return;
      const slug = rest.slice(0, slash);
      if (!builder.slugs.has(slug)) {
        violations.push(`${from}: cross-builder private helper ${target}`);
      }
    };

    for (const builder of builders) {
      const visited = new Set<string>([builder.publicFile]);
      for (const item of imports.get(builder.publicFile) ?? []) {
        const target = resolve(builder.publicFile, item.specifier);
        if (target !== undefined && builder.impls.has(target)) continue;
        checkImport(builder, builder.publicFile, item);
      }
      const queue = [...builder.impls];
      while (queue.length > 0) {
        const current = queue.shift()!;
        if (visited.has(current)) continue;
        visited.add(current);
        for (const item of imports.get(current) ?? []) {
          const target = resolve(current, item.specifier);
          if (target !== undefined && target.startsWith(rootFor(builder.layer)) && !visited.has(target)) {
            queue.push(target);
          }
          if (target !== undefined && builder.impls.has(target)) continue;
          checkImport(builder, current, item);
        }
      }
    }
  }

  function rootFor(layer: "primitives" | "templates"): string {
    return internalRoot(layer);
  }

  const runtimeCycles = findCycles(files, imports, (item) => !item.typeOnly, resolve);
  const typeCycles = findCycles(files, imports, () => true, resolve);
  const unreachable = options.reachability === false ? [] : findUnreachable(files, imports, resolve);
  return { violations: [...new Set(violations)].sort(), runtimeCycles, typeCycles, unreachable };
}

function findCycles(
  files: ReadonlyMap<string, string>,
  imports: ReadonlyMap<string, IImport[]>,
  accept: (item: IImport) => boolean,
  resolve: (from: string, specifier: string) => string | undefined,
): string[] {
  const scope = [...files.keys()].filter((file) =>
    (file.startsWith("primitives/") || file.startsWith("templates/") ||
      file.startsWith("internal/primitives/") || file.startsWith("internal/templates/")) &&
    !isTest(file));
  const set = new Set(scope);
  const graph = new Map<string, string[]>();
  for (const file of scope) {
    const edges: string[] = [];
    for (const item of imports.get(file) ?? []) {
      if (!accept(item)) continue;
      const target = resolve(file, item.specifier);
      if (target && set.has(target)) edges.push(target);
    }
    graph.set(file, edges);
  }
  const state = new Map<string, number>();
  const cycles: string[] = [];
  const visit = (file: string, trail: string[]): void => {
    if (state.get(file) === 1) {
      cycles.push([...trail.slice(trail.indexOf(file)), file].join(" -> "));
      return;
    }
    if (state.get(file) === 2) return;
    state.set(file, 1);
    for (const next of graph.get(file) ?? []) visit(next, [...trail, file]);
    state.set(file, 2);
  };
  for (const file of scope) if (!state.get(file)) visit(file, []);
  return [...new Set(cycles)].sort();
}

function findUnreachable(
  files: ReadonlyMap<string, string>,
  imports: ReadonlyMap<string, IImport[]>,
  resolve: (from: string, specifier: string) => string | undefined,
): string[] {
  const reachable = new Set<string>();
  const roots = [...files.keys()].filter((file) =>
    (isPublicModule(file) || file.startsWith("executable/") || isTest(file)));
  const stack = [...roots];
  while (stack.length > 0) {
    const file = stack.pop()!;
    if (reachable.has(file)) continue;
    reachable.add(file);
    for (const item of imports.get(file) ?? []) {
      const target = resolve(file, item.specifier);
      if (target && !reachable.has(target)) stack.push(target);
    }
  }
  return [...files.keys()].filter((file) =>
    file.startsWith("internal/") && !isTest(file) && !reachable.has(file)).sort();
}

function diskFiles(root: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const file of collectFiles(root)) map.set(relative(file), fs.readFileSync(file, "utf8"));
  return map;
}

test("template and primitive builders call only their own private implementation, public builders and interface", () => {
  const result = inspect(diskFiles(SRC));
  assert.deepEqual(result.violations, []);
});

test("boundary guard rejects private type imports, same-directory private calls, shared root private calls and cross-slug helpers", () => {
  const valid = {
    "templates/A.ts": 'import { declareA } from "../internal/templates/a/declareA";\nexport namespace A { export function part(x: number) { return declareA(x); } }',
    "primitives/assembly/AutoMovieArchetypePart.ts": "export const AutoMovieArchetypePart = {};\n",
    "internal/templates/a/declareA.ts": 'import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";\nimport { helper } from "./helper";\nexport function declareA(x: number) { return helper(AutoMovieArchetypePart, x); }',
    "internal/templates/a/helper.ts": "export function helper(a: unknown, x: number) { return x; }",
  };
  assert.deepEqual(inspect(new Map(Object.entries(valid))).violations, []);

  const typeImport = {
    ...valid,
    "internal/templates/a/declareA.ts": 'import type { B } from "../b/declareB";\nimport { helper } from "./helper";\nexport function declareA(x: number) { return helper(null, x) as B; }',
    "templates/B.ts": 'import { declareB } from "../internal/templates/b/declareB";\nexport namespace B { export function part(x: number) { return declareB(x); } }',
    "internal/templates/b/declareB.ts": "export interface B { readonly x: number }\nexport function declareB(x: number): B { return { x }; }",
  };
  assert.ok(inspect(new Map(Object.entries(typeImport))).violations.some((line) => line.includes("private implementation of another builder")));

  const sameDirectory = {
    "templates/A.ts": 'import { declareA } from "../internal/templates/shared/declareA";\nexport namespace A { export function part(x: number) { return declareA(x); } }',
    "internal/templates/shared/declareA.ts": 'import { declareB } from "./declareB";\nexport function declareA(x: number) { return declareB(x); }',
    "templates/B.ts": 'import { declareB } from "../internal/templates/shared/declareB";\nexport namespace B { export function part(x: number) { return declareB(x); } }',
    "internal/templates/shared/declareB.ts": "export function declareB(x: number) { return x; }",
  };
  assert.ok(inspect(new Map(Object.entries(sameDirectory))).violations.some((line) => line.includes("private implementation of another builder")));

  const sharedRoot = {
    ...sameDirectory,
    "internal/templates/shared/declareA.ts": 'import { shared } from "../shared";\nexport function declareA(x: number) { return shared(x); }',
    "internal/templates/shared.ts": 'import { declareB } from "./shared/declareB";\nexport function shared(x: number) { return declareB(x); }',
  };
  assert.ok(inspect(new Map(Object.entries(sharedRoot))).violations.some((line) => line.includes("private implementation of another builder")));

  const crossSlug = {
    "templates/A.ts": 'import { declareA } from "../internal/templates/a/declareA";\nexport namespace A { export function part(x: number) { return declareA(x); } }',
    "internal/templates/a/declareA.ts": 'import { helper } from "../b/helper";\nexport function declareA(x: number) { return helper(x); }',
    "internal/templates/b/helper.ts": "export function helper(x: number) { return x; }",
  };
  assert.ok(inspect(new Map(Object.entries(crossSlug))).violations.some((line) => line.includes("cross-builder private helper")));
});

test("public and internal layers are runtime-acyclic including barrels", () => {
  const result = inspect(diskFiles(SRC), { reachability: false });
  assert.deepEqual(result.runtimeCycles, []);
});

test("cart dispatch distinguishes a type reference from a runtime return through the public barrel", () => {
  const cart = "templates/vehicles/Cart.ts";
  const dispatch = "internal/templates/transport/dispatch.ts";
  const hand = "internal/templates/hand.ts";
  const barrel = "templates/vehicles/index.ts";
  const cycle = [hand, barrel, cart, dispatch, hand].join(" -> ");
  const graph = (clause: string) => inspect(new Map([
    [hand, clause],
    [barrel, 'export { Cart } from "./Cart";'],
    [cart, 'import { dispatch } from "../../internal/templates/transport/dispatch";'],
    [dispatch, 'import { hand } from "../hand";'],
  ]));
  const types = graph('import type { Cart } from "../../templates/vehicles";');
  assert.deepEqual(types.runtimeCycles, []);
  assert.deepEqual(types.typeCycles, [cycle]);
  const values = graph('import { Cart } from "../../templates/vehicles";');
  assert.deepEqual(values.runtimeCycles, [cycle]);
});

test("type-inclusive cycles are reported separately from runtime cycles", () => {
  const result = inspect(diskFiles(SRC), { reachability: false });
  assert.deepEqual(result.runtimeCycles, []);
  for (const cycle of result.typeCycles) assert.ok(cycle.includes(" -> "), cycle);
});

test("no unreachable internal files remain", () => {
  const result = inspect(diskFiles(SRC), { boundaries: false });
  assert.deepEqual(result.unreachable, []);
});

test("root barrel and package exports remain the two-layer entry without legacy names", () => {
  const index = fs.readFileSync(path.join(SRC, "index.ts"), "utf8").trim().split(/\r?\n/u);
  assert.deepEqual(index, ['export * from "./primitives";', 'export * from "./templates";']);
  const manifest = JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, "package.json"), "utf8")) as {
    readonly publishConfig: { readonly exports: Readonly<Record<string, unknown>> };
  };
  assert.deepEqual(Object.keys(manifest.publishConfig.exports).sort(),
    [".", "./.agents/skills/*.md", "./AGENTS.md", "./package.json"]);
  const banned = /\b(AutoMovieArchetypeFamilies|AutoMovieArchetypeDetail|AutoMovieArchetypePaint|AutoMovieArchetypeBand|AutoMovieArchetypeDensity|AutoMovieArchetypeFriction|AutoMovieArchetypeMaterial|AutoMovieArchetypeGarment|AutoMovieArchetypeDrape|AutoMovieArchetypeEnvironment|declareMechanismPart|declareDrawnPart|passedOn)\b|@automovie\/archetypes\/garment/u;
  const violations: string[] = [];
  for (const file of collectFiles(SRC)) {
    const rel = relative(file);
    if (isTest(rel)) continue;
    if (banned.test(fs.readFileSync(file, "utf8"))) violations.push(rel);
  }
  assert.deepEqual(violations, []);
});
