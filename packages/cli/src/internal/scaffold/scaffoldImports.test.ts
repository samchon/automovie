import assert from "node:assert/strict";
import fs from "node:fs";
import { builtinModules } from "node:module";
import path from "node:path";
import * as ts from "typescript/ast";
import { API, JsxEmit, ModuleKind, SymbolFlags, type Symbol } from "typescript/sync";
import { test } from "vitest";

import { AutoMovieCliScaffold } from "../../scaffold/AutoMovieCliScaffold";

interface IExport {
  readonly value: boolean;
  readonly type: boolean;
}

type ExportMap = ReadonlyMap<string, IExport>;

interface IPackages {
  readonly entries: ReadonlySet<string>;
  readonly exports: ReadonlyMap<string, ExportMap>;
  readonly declared: ReadonlySet<string>;
  readonly unresolved: ReadonlySet<string>;
}

const CLI_ROOT: string = path.resolve(__dirname, "../../..");
const root: string = path.resolve(CLI_ROOT, "../..");
const readJson = <Value>(file: string): Value =>
  JSON.parse(fs.readFileSync(file, "utf8")) as Value;

function packageName(specifier: string): string {
  if (specifier.startsWith("@")) return specifier.split("/").slice(0, 2).join("/");
  return specifier.split("/")[0]!;
}

function loadPackages(api: API, files: Record<string, string>): IPackages {
  const manifests = fs
    .readdirSync(path.join(root, "packages"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(root, "packages", entry.name, "package.json"))
    .filter((file) => fs.existsSync(file))
    .map((file) => readJson<{
      name: string;
      private?: boolean;
      publishConfig?: { exports?: Record<string, { types?: string; default?: string } | string> };
    }>(file))
    .filter((manifest) => manifest.private !== true);
  const production = JSON.parse(files["package.json"]!) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const declared = new Set([
    ...Object.keys(production.dependencies ?? {}),
    ...Object.keys(production.devDependencies ?? {}),
  ]);
  const entries: Set<string> = new Set();
  const sources: Map<string, string> = new Map();
  for (const manifest of manifests) {
    const home: string = manifest.name === "automovie"
      ? CLI_ROOT
      : path.join(root, "packages", manifest.name.slice("@automovie/".length));
    for (const [key, entry] of Object.entries(manifest.publishConfig?.exports ?? {})) {
      const specifier: string = key === "." ? manifest.name : `${manifest.name}/${key.slice(2)}`;
      entries.add(specifier);
      if (key === "./package.json") continue;
      const types: string = typeof entry === "string" ? entry : entry.types ?? entry.default ?? "";
      if (!/\.(?:d\.ts|ts|js)$/u.test(types)) continue;
      const source: string = types
        .replace(/^\.\/lib\//u, "src/")
        .replace(/\.d\.ts$/u, ".ts")
        .replace(/\.js$/u, ".ts");
      const full: string = path.join(home, source);
      assert.ok(fs.existsSync(full), `${specifier} source ${full}`);
      sources.set(specifier, full);
    }
  }
  const unresolvedEntries: Set<string> = new Set();
  for (const name of declared) {
    if (name.startsWith("@automovie/") || name === "automovie" || name.startsWith("@types/")) continue;
    const manifestFile: string | null = installedManifest(name);
    if (manifestFile === null) continue;
    const manifest = readJson<{
      types?: string;
      typings?: string;
      exports?: Record<string, { types?: string; default?: string } | string>;
    }>(manifestFile);
    const home: string = path.dirname(manifestFile);
    const entry = manifest.exports?.["."];
    let types: unknown = typeof entry === "string"
      ? (/\.(?:d\.ts|ts)$/u.test(entry) ? entry : undefined)
      : entry?.types;
    types ??= manifest.types ?? manifest.typings;
    let typesHome: string = home;
    if (typeof types !== "string" || !/\.(?:d\.ts|ts)$/u.test(types)) {
      const typesName: string = name.startsWith("@")
        ? `@types/${name.slice(1).replace("/", "__")}`
        : `@types/${name}`;
      const typesManifestFile: string | null = installedManifest(typesName);
      if (typesManifestFile !== null) {
        const typesManifest = readJson<{ types?: string; typings?: string }>(typesManifestFile);
        const relative: unknown = typesManifest.types ?? typesManifest.typings;
        if (typeof relative === "string") {
          types = path.join(path.dirname(typesManifestFile), relative);
          typesHome = path.dirname(typesManifestFile);
        }
      }
    }
    if (typeof types === "string" && /\.(?:d\.ts|ts)$/u.test(types)) {
      const full: string = path.isAbsolute(types) ? types : path.join(home, types);
      if (fs.existsSync(full)) sources.set(name, full);
    }
    for (const [key, exported] of Object.entries(manifest.exports ?? {})) {
      if ((key !== "." && !key.startsWith("./")) || key.includes("*")) continue;
      const specifier: string = key === "." ? name : `${name}/${key.slice(2)}`;
      const explicit = typeof exported === "string" ? undefined : exported?.types;
      const targets: string[] = [];
      if (typeof explicit === "string") targets.push(explicit);
      else if (typeof exported === "string") targets.push(exported);
      else if (exported !== null && typeof exported === "object") {
        for (const condition of Object.values(exported))
          if (typeof condition === "string") targets.push(condition);
      }
      const candidates: string[] = [];
      for (const target of targets) {
        const resolved = path.resolve(home, target);
        if (/\.d\.(?:ts|cts|mts)$/u.test(resolved)) candidates.push(resolved);
        else {
          const stem = resolved.replace(/\.(?:c|m)?js$/u, "");
          candidates.push(`${stem}.d.ts`, `${stem}.d.cts`, `${stem}.d.mts`,
            path.join(resolved, "index.d.ts"));
        }
      }
      if (key !== ".")
        candidates.push(path.join(typesHome, `${key.slice(2)}.d.ts`));
      const full: string | undefined = candidates.find((candidate) => fs.existsSync(candidate));
      if (full === undefined) unresolvedEntries.add(specifier);
      else sources.set(specifier, full);
    }
  }
  const unresolvedThirdParty: string[] = [...declared].filter((name) =>
    !name.startsWith("@automovie/") && name !== "automovie" && !name.startsWith("@types/") &&
    !sources.has(name));
  const snapshot = api.createSnapshot({
    createPrograms: [{
      rootFiles: [...sources.values()],
      compilerOptions: {
        module: ModuleKind.CommonJS,
        types: [],
        noLib: true,
        jsx: JsxEmit.ReactJSX,
      },
    }],
  });
  try {
    const project = snapshot.getProjects()[0]!;
    const checker = project.checker;
    const exports: Map<string, ExportMap> = new Map();
    for (const [specifier, file] of sources) {
      const source = project.program.getSourceFile(file) ??
        project.program.getSourceFile(file.replaceAll("\\", "/"));
      assert.ok(source !== undefined, file);
      const moduleSymbol = checker.getSymbolAtLocation(source);
      if (moduleSymbol === undefined) {
        exports.set(specifier, new Map());
        continue;
      }
      const map: Map<string, IExport> = new Map();
      for (const symbol of checker.getExportsOfModule(moduleSymbol)) {
        let resolved: Symbol = symbol;
        if (resolved.flags & SymbolFlags.Alias) resolved = checker.getAliasedSymbol(resolved);
        map.set(symbol.name, {
          value: (resolved.flags & (SymbolFlags.Value | SymbolFlags.Namespace | SymbolFlags.Module)) !== 0,
          type: (resolved.flags & (SymbolFlags.Type | SymbolFlags.Namespace | SymbolFlags.Module)) !== 0,
        });
      }
      exports.set(specifier, map);
    }
    for (const name of unresolvedThirdParty) unresolvedEntries.add(name);
    return { entries, exports, declared, unresolved: unresolvedEntries };
  } finally {
    snapshot.dispose();
  }
}

/** Collect exported names and their value/type meaning from one generated module. */
function relativeExports(
  api: API,
  files: Record<string, string>,
  name: string,
  cache: Map<string, ExportMap>,
  seen: Set<string> = new Set(),
): ExportMap {
  const cached = cache.get(name);
  if (cached !== undefined) return cached;
  assert.ok(!seen.has(name), `relative export cycle at ${name}`);
  seen.add(name);
  const text = files[name];
  assert.ok(text !== undefined, name);
  const retained = api.createSourceFile(name, text);
  const map: Map<string, IExport> = new Map();
  try {
    const declared: Map<string, IExport> = new Map();
    for (const statement of retained.sourceFile.statements) {
      const exported: boolean = (statement as { modifiers?: readonly ts.Node[] }).modifiers
        ?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword) ?? false;
      if (statement.kind === ts.SyntaxKind.VariableStatement) {
        const list = (statement as { declarationList?: { declarations?: readonly ts.Node[] } }).declarationList;
        for (const declaration of list?.declarations ?? []) {
          const nameNode = (declaration as { name?: ts.Node }).name;
          const identifier: string | null = nameNode !== undefined && "text" in nameNode &&
            typeof nameNode.text === "string" ? nameNode.text : null;
          if (identifier !== null) {
            const meaning: IExport = { value: true, type: false };
            declared.set(identifier, meaning);
            if (exported) map.set(identifier, meaning);
          }
        }
        continue;
      }
      const nameNode = (statement as { name?: ts.Node }).name;
      const identifier: string | null = nameNode !== undefined && "text" in nameNode &&
        typeof nameNode.text === "string" ? nameNode.text : null;
      const meaning: IExport | null = statement.kind === ts.SyntaxKind.FunctionDeclaration
        ? { value: true, type: false }
        : statement.kind === ts.SyntaxKind.ClassDeclaration || statement.kind === ts.SyntaxKind.EnumDeclaration ||
            statement.kind === ts.SyntaxKind.ModuleDeclaration
          ? { value: true, type: true }
          : statement.kind === ts.SyntaxKind.InterfaceDeclaration || statement.kind === ts.SyntaxKind.TypeAliasDeclaration
            ? { value: false, type: true }
            : null;
      if (identifier !== null && meaning !== null) {
        declared.set(identifier, meaning);
        if (exported) map.set(identifier, meaning);
      }
      if (ts.isExportDeclaration(statement)) {
        const specifier = statement.moduleSpecifier;
        const target: ExportMap | null = specifier !== undefined && ts.isStringLiteral(specifier)
          ? relativeTarget(api, files, name, specifier.text, cache, seen)
          : null;
        const clause = statement.exportClause;
        if (clause !== undefined && ts.isNamedExports(clause)) {
          for (const element of clause.elements) {
            const sourceName: string = (element.propertyName ?? element.name).text;
            const exportedName: string = element.name.text;
            const typeOnly: boolean = statement.isTypeOnly || element.isTypeOnly;
            const narrow = (found: IExport): IExport => typeOnly ? { value: false, type: found.type } : found;
            if (target !== null) {
              const found = target.get(sourceName);
              assert.ok(found !== undefined, `${name} re-exports ${sourceName}`);
              map.set(exportedName, narrow(found));
            } else {
              const found = declared.get(sourceName);
              if (found !== undefined) map.set(exportedName, narrow(found));
            }
          }
        } else if (target !== null && statement.exportClause === undefined) {
          for (const [key, value] of target)
            map.set(key, statement.isTypeOnly ? { value: false, type: value.type } : value);
        } else if (target !== null && statement.exportClause !== undefined &&
            ts.isNamespaceExport(statement.exportClause)) {
          map.set(statement.exportClause.name.text,
            statement.isTypeOnly ? { value: false, type: true } : { value: true, type: true });
        }
      }
    }
  } finally {
    retained.dispose();
  }
  const frozen: ExportMap = map;
  cache.set(name, frozen);
  return frozen;
}

function resolveRelative(files: Record<string, string>, from: string, specifier: string): string | null {
  const base: string = path.posix.normalize(path.posix.join(path.posix.dirname(from), specifier));
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`])
    if (Object.hasOwn(files, candidate)) return candidate;
  return null;
}

function relativeTarget(
  api: API,
  files: Record<string, string>,
  from: string,
  specifier: string,
  cache: Map<string, ExportMap>,
  seen: Set<string>,
): ExportMap {
  const target = resolveRelative(files, from, specifier);
  assert.ok(target !== null, `${from}: cannot resolve ${specifier}`);
  return relativeExports(api, files, target, cache, seen);
}

function installedManifest(pkg: string): string | null {
  const candidates: string[] = [
    root,
    path.join(root, "website"),
    path.join(root, "config"),
    path.join(root, "test"),
    ...fs.readdirSync(path.join(root, "packages"), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => path.join(root, "packages", entry.name)),
  ];
  for (const candidate of candidates) {
    const file: string = path.join(candidate, "node_modules", pkg, "package.json");
    if (fs.existsSync(file)) return file;
  }
  const pnpm: string = path.join(root, "node_modules", ".pnpm");
  if (!fs.existsSync(pnpm)) return null;
  const prefix: string = `${pkg.replaceAll("/", "+")}@`;
  for (const entry of fs.readdirSync(pnpm)) {
    if (!entry.startsWith(prefix)) continue;
    const file: string = path.join(pnpm, entry, "node_modules", pkg, "package.json");
    if (fs.existsSync(file)) return file;
  }
  return null;
}

function sourceErrors(
  api: API,
  files: Record<string, string>,
  name: string,
  text: string,
  packages: IPackages,
  relativeCache: Map<string, ExportMap> = new Map(),
): string[] {
  const errors: string[] = [];
  const retained = api.createSourceFile(name, text);
  try {
    const checkTarget = (specifier: string): ExportMap | null => {
      if (specifier.startsWith(".")) {
        const target = resolveRelative(files, name, specifier);
        if (target === null) {
          errors.push(`${name}: cannot resolve ${specifier}`);
          return null;
        }
        return relativeExports(api, files, target, relativeCache);
      }
      const pkg = packageName(specifier);
      if (specifier.startsWith("@automovie/") || pkg === "automovie") {
        if (!packages.declared.has(pkg)) {
          errors.push(`${name}: ${specifier} is not declared in this scaffold`);
          return null;
        }
        if (!packages.entries.has(specifier)) {
          errors.push(`${name}: ${specifier} is not a published package entry`);
          return null;
        }
        return packages.exports.get(specifier) ?? new Map();
      }
      if (specifier.startsWith("node:") || builtinModules.includes(pkg)) return null;
      if (!packages.declared.has(pkg)) {
        errors.push(`${name}: ${specifier} is not a declared package`);
        return null;
      }
      const installed: string | null = installedManifest(pkg);
      if (installed === null) {
        errors.push(`${name}: ${specifier} is not installed`);
        return null;
      }
      if (specifier !== pkg) {
        const manifest = readJson<{
          exports?: Record<string, unknown>;
        }>(installed);
        const subpath: string = `./${specifier.slice(pkg.length + 1)}`;
        if (manifest.exports === undefined || !Object.hasOwn(manifest.exports, subpath)) {
          errors.push(`${name}: ${specifier} is not an installed package entry`);
          return null;
        }
      }
      const map = packages.exports.get(specifier);
      if (map === undefined) {
        if (packages.unresolved.has(specifier))
          errors.push(`${name}: package entry ${specifier} has no resolved declarations`);
        return null;
      }
      return map;
    };
    for (const statement of retained.sourceFile.statements) {
      if (ts.isImportDeclaration(statement)) {
        const specifier = statement.moduleSpecifier;
        if (!ts.isStringLiteral(specifier)) continue;
        const target = checkTarget(specifier.text);
        const clause = statement.importClause;
        if (clause === undefined) continue;
        const bindings = clause.namedBindings;
        if (bindings !== undefined && ts.isNamedImports(bindings))
          for (const element of bindings.elements) {
            if (element.propertyName !== undefined)
              errors.push(`${name}: named import alias ${element.propertyName.text} as ${element.name.text}`);
            const imported: string = (element.propertyName ?? element.name).text;
            if (target === null) continue;
            const found = target.get(imported);
            if (found === undefined) {
              errors.push(`${name}: missing public export ${imported} from ${specifier.text}`);
              continue;
            }
            const clauseTypeOnly: boolean =
              (clause as unknown as { isTypeOnly?: boolean }).isTypeOnly === true;
            const typeOnly: boolean = clauseTypeOnly || element.isTypeOnly;
            if (!typeOnly && !found.value)
              errors.push(`${name}: type-only export ${imported} imported as value from ${specifier.text}`);
            if (typeOnly && !found.type)
              errors.push(`${name}: value export ${imported} imported as type from ${specifier.text}`);
          }
        if (clause.name !== undefined && target !== null) {
          const found = target.get("default");
          if (found === undefined)
            errors.push(`${name}: missing default export from ${specifier.text}`);
        }
      } else if (ts.isExportDeclaration(statement)) {
        const specifier = statement.moduleSpecifier;
        if (specifier === undefined || !ts.isStringLiteral(specifier)) continue;
        const target = checkTarget(specifier.text);
        const clause = statement.exportClause;
        if (clause !== undefined && ts.isNamedExports(clause))
          for (const element of clause.elements) {
            const sourceName: string = (element.propertyName ?? element.name).text;
            if (target === null) continue;
            const found = target.get(sourceName);
            if (found === undefined) {
              errors.push(`${name}: re-export source ${sourceName} missing from ${specifier.text}`);
              continue;
            }
            const typeOnly: boolean = statement.isTypeOnly || element.isTypeOnly;
            if (!typeOnly && !found.value)
              errors.push(`${name}: type-only export ${sourceName} re-exported as value from ${specifier.text}`);
            if (typeOnly && !found.type)
              errors.push(`${name}: value export ${sourceName} re-exported as type from ${specifier.text}`);
          }
      }
    }
  } finally {
    retained.dispose();
  }
  return errors;
}

test("every generated scaffold import names a published export without an alias", (): void => {
  for (const kind of ["production", "workspace"] as const) {
    const files: Record<string, string> = AutoMovieCliScaffold.create({
      kind, name: "imports", title: "Imports",
    });
    const api: API = new API({ cwd: process.cwd() });
    try {
      const packages: IPackages = loadPackages(api, files);
      const relativeCache: Map<string, ExportMap> = new Map();
      const errors: string[] = [];
      for (const [file, text] of Object.entries(files))
        if (/\.(?:ts|tsx|mts|cts)$/u.test(file))
          errors.push(...sourceErrors(api, files, file, text, packages, relativeCache));
      assert.deepEqual(errors, [], kind);

      const helper = "export const value = 1;\nexport interface Shape { x: number }\nexport function typed(): number { return value; }\n";
      const localFiles: Record<string, string> = { ...files, "src/helper.ts": helper };
      const check = (text: string): string[] =>
        sourceErrors(api, localFiles, "src/control.ts", text, packages, new Map());
      assert.deepEqual(check('import { value } from "./helper";\n'), []);
      assert.deepEqual(check('import { value as renamed } from "./helper";\n'), [
        "src/control.ts: named import alias value as renamed",
      ]);
      assert.deepEqual(check('import { missing } from "./helper";\n'), [
        "src/control.ts: missing public export missing from ./helper",
      ]);
      assert.deepEqual(check('import { Shape } from "./helper";\n'), [
        "src/control.ts: type-only export Shape imported as value from ./helper",
      ]);
      assert.deepEqual(check('import type { Shape } from "./helper";\n'), []);
      assert.deepEqual(check('import type { value } from "./helper";\n'), [
        "src/control.ts: value export value imported as type from ./helper",
      ]);
      assert.deepEqual(check('export { value as alias } from "./helper";\n'), []);
      assert.deepEqual(check('export { missing as alias } from "./helper";\n'), [
        "src/control.ts: re-export source missing missing from ./helper",
      ]);
      const barrelFiles: Record<string, string> = {
        ...localFiles,
        "src/shape.ts": "export class Shape { x: number = 1; }\n",
        "src/typeBarrel.ts": 'export type { Shape } from "./shape";\n',
        "src/valueBarrel.ts": 'export { Shape } from "./shape";\n',
        "src/typeStarBarrel.ts": 'export type * from "./shape";\nexport type * as shapeNamespace from "./shape";\n',
      };
      const checkBarrel = (text: string): string[] =>
        sourceErrors(api, barrelFiles, "src/control.ts", text, packages, new Map());
      assert.deepEqual(checkBarrel('import { Shape } from "./valueBarrel";\n'), []);
      assert.deepEqual(checkBarrel('import { Shape } from "./typeBarrel";\n'), [
        "src/control.ts: type-only export Shape imported as value from ./typeBarrel",
      ]);
      assert.deepEqual(checkBarrel('import type { Shape } from "./typeBarrel";\n'), []);
      assert.deepEqual(checkBarrel('import { Shape } from "./typeStarBarrel";\n'), [
        "src/control.ts: type-only export Shape imported as value from ./typeStarBarrel",
      ]);
      assert.deepEqual(checkBarrel('import type { Shape } from "./typeStarBarrel";\n'), []);
      assert.deepEqual(checkBarrel('import type { shapeNamespace } from "./typeStarBarrel";\n'), []);
      assert.deepEqual(checkBarrel('import { shapeNamespace } from "./typeStarBarrel";\n'), [
        "src/control.ts: type-only export shapeNamespace imported as value from ./typeStarBarrel",
      ]);
      assert.deepEqual(check('import { AutoMovieCliLint } from "automovie";\n'), []);
      assert.deepEqual(check('import { AutoMovieCliLint } from "automovie/src/index";\n'), [
        "src/control.ts: automovie/src/index is not a published package entry",
      ]);
      if (kind === "production") {
        assert.deepEqual(check('import { useState as use } from "react";\n'), [
          "src/control.ts: named import alias useState as use",
        ]);
        assert.deepEqual(check('import { Missing } from "react";\n'), [
          "src/control.ts: missing public export Missing from react",
        ]);
        assert.deepEqual(check('import { renderToString } from "react-dom/server";\n'), []);
        assert.deepEqual(check('import { Missing } from "react-dom/server";\n'), [
          "src/control.ts: missing public export Missing from react-dom/server",
        ]);
        assert.deepEqual(check('import * as unknown from "unknown-pkg";\n'), [
          "src/control.ts: unknown-pkg is not a declared package",
        ]);
        assert.deepEqual(check('import "unknown-pkg";\n'), [
          "src/control.ts: unknown-pkg is not a declared package",
        ]);
        assert.deepEqual(check('import "react";\n'), []);
        assert.deepEqual(check('import { run } from "@automovie/host/executable";\n'), []);
        assert.deepEqual(check('import { run } from "@automovie/host/not-exported";\n'), [
          "src/control.ts: @automovie/host/not-exported is not a published package entry",
        ]);
        assert.ok(packages.exports.get("typescript")?.has("version"));
        assert.ok(packages.exports.get("typescript")?.has("versionMajorMinor"));
        assert.deepEqual(check('import { version, versionMajorMinor } from "typescript";\n'), []);
        assert.deepEqual(check('import { Missing } from "typescript";\n'), [
          "src/control.ts: missing public export Missing from typescript",
        ]);
        assert.ok(packages.exports.get("typescript/sync")?.has("API"));
        assert.deepEqual(check('import { API } from "typescript/sync";\n'), []);
        assert.deepEqual(check('import { Missing } from "typescript/sync";\n'), [
          "src/control.ts: missing public export Missing from typescript/sync",
        ]);
        assert.ok((packages.exports.get("@wrtnlabs/evidence")?.size ?? 0) > 0);
        assert.deepEqual(check('import { EvidenceChecker } from "@wrtnlabs/evidence";\n'), []);
        assert.deepEqual(check('import { Missing } from "@wrtnlabs/evidence";\n'), [
          "src/control.ts: missing public export Missing from @wrtnlabs/evidence",
        ]);
        assert.deepEqual(check('import { useState } from "react";\n'), []);
        assert.deepEqual(check('import { Missing } from "react/package.json";\n'), [
          "src/control.ts: package entry react/package.json has no resolved declarations",
        ]);
      } else {
        assert.deepEqual(check('import { useState } from "react";\n'), [
          "src/control.ts: react is not a declared package",
        ]);
        assert.deepEqual(check('import { run } from "@automovie/host/executable";\n'), [
          "src/control.ts: @automovie/host/executable is not declared in this scaffold",
        ]);
        assert.deepEqual(check('import * as unknown from "unknown-pkg";\n'), [
          "src/control.ts: unknown-pkg is not a declared package",
        ]);
        assert.deepEqual(check('import "unknown-pkg";\n'), [
          "src/control.ts: unknown-pkg is not a declared package",
        ]);
      }
    } finally {
      api.close();
    }
  }
});
