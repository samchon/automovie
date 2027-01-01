import assert from "node:assert/strict";
import fs from "node:fs";
import { builtinModules } from "node:module";
import path from "node:path";
import * as ts from "typescript/ast";
import { API, JsxEmit, ModuleKind, SymbolFlags } from "typescript/sync";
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
  const manifests = readJson<{ automovie: string[] }>(
    path.join(CLI_ROOT, "generated/pnpm-workspace.json"),
  ).automovie
    .map((name) => path.join(root, "packages", name === "automovie" ? "cli" : name.slice("@automovie/".length), "package.json"))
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
        // A type-only edge anywhere in the forwarding chain cuts off the value.
        const meanings = checker.getSymbolFlags(symbol);
        map.set(symbol.name, {
          value: (checker.getSymbolFlags(symbol, true) & SymbolFlags.Value) !== 0,
          type: (meanings & (SymbolFlags.Type | SymbolFlags.Namespace | SymbolFlags.Module)) !== 0,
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

function emitsNamespace(node: ts.ModuleDeclaration): boolean {
  const body = node.body;
  if (!body) return false;
  if (ts.isModuleDeclaration(body)) return emitsNamespace(body);
  return ts.isModuleBlock(body) && body.statements.some((item) =>
    ts.isModuleDeclaration(item) ? emitsNamespace(item) :
      !ts.isInterfaceDeclaration(item) && !ts.isTypeAliasDeclaration(item));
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
        : ts.isModuleDeclaration(statement)
          ? { value: emitsNamespace(statement), type: true }
        : statement.kind === ts.SyntaxKind.ClassDeclaration || statement.kind === ts.SyntaxKind.EnumDeclaration
          ? { value: true, type: true }
          : statement.kind === ts.SyntaxKind.InterfaceDeclaration || statement.kind === ts.SyntaxKind.TypeAliasDeclaration
            ? { value: false, type: true }
            : null;
      if (meaning !== null) {
        if (identifier !== null) declared.set(identifier, meaning);
        const primary = (statement as { modifiers?: readonly ts.Node[] }).modifiers
          ?.some((item) => item.kind === ts.SyntaxKind.DefaultKeyword);
        if (primary) map.set("default", meaning);
        else if (exported && identifier !== null) map.set(identifier, meaning);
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
            if (key !== "default") map.set(key, statement.isTypeOnly ? { value: false, type: value.type } : value);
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
  if (Object.hasOwn(files, base)) return base;
  if (path.posix.extname(specifier) !== "") return null;
  for (const stem of [base, path.posix.join(base, "index")])
    for (const extension of [".ts", ".tsx", ".js", ".jsx", ".mts", ".mjs"])
      if (Object.hasOwn(files, stem + extension)) return stem + extension;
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
    const namespaces = new Map<string, ExportMap>();
    const typeNamespaces = new Set<string>();
    for (const statement of retained.sourceFile.statements) {
      if (ts.isImportDeclaration(statement)) {
        const specifier = statement.moduleSpecifier;
        if (!ts.isStringLiteral(specifier)) continue;
        const target = checkTarget(specifier.text);
        const clause = statement.importClause;
        if (clause === undefined) continue;
        const bindings = clause.namedBindings;
        if (target && bindings && ts.isNamespaceImport(bindings)) {
          namespaces.set(bindings.name.text, target);
          if (clause.phaseModifier === ts.SyntaxKind.TypeKeyword) typeNamespaces.add(bindings.name.text);
        }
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
            const clauseTypeOnly: boolean = clause.phaseModifier === ts.SyntaxKind.TypeKeyword;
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
          else if (clause.phaseModifier !== ts.SyntaxKind.TypeKeyword && !found.value)
            errors.push(`${name}: type-only default imported as value from ${specifier.text}`);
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
    const dynamic = new Map<number, ExportMap | null>();
    function member(node: ts.Node, key: string): void {
      if (ts.isParenthesizedExpression(node) || ts.isAwaitExpression(node))
        return member(node.expression, key);
      if (ts.isIdentifier(node)) {
        const target = namespaces.get(node.text);
        if (target && (typeNamespaces.has(node.text) || !target.get(key)?.value))
          errors.push(`${name}: missing runtime member ${node.text}.${key}`);
      } else if (ts.isCallExpression(node)) {
        const target = dynamic.get(node.pos);
        if (target && !target.get(key)?.value)
          errors.push(`${name}: missing dynamic member ${key}`);
      }
    }
    function inspect(node: ts.Node): void {
      const hidden: [string, ExportMap][] = [];
      function hide(binding: ts.Node | undefined): void {
        if (!binding) return;
        if (ts.isIdentifier(binding)) {
          const target = namespaces.get(binding.text);
          if (target) {
            hidden.push([binding.text, target]);
            namespaces.delete(binding.text);
          }
        } else if (ts.isObjectBindingPattern(binding) || ts.isArrayBindingPattern(binding)) {
          for (const element of binding.elements) hide(element.name);
        }
      }
      if (namespaces.size && (ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) ||
          ts.isArrowFunction(node) || ts.isMethodDeclaration(node))) {
        if (ts.isFunctionExpression(node)) hide(node.name);
        for (const parameter of node.parameters) hide(parameter.name);
      } else if (namespaces.size && ts.isBlock(node)) {
        for (const statement of node.statements) {
          if (ts.isVariableStatement(statement))
            for (const declaration of statement.declarationList.declarations) hide(declaration.name);
          else if (ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement))
            hide(statement.name);
        }
      } else if (namespaces.size && ts.isCatchClause(node)) {
        hide(node.variableDeclaration?.name);
      } else if (namespaces.size && (ts.isForOfStatement(node) || ts.isForInStatement(node) ||
          ts.isForStatement(node)) && node.initializer && ts.isVariableDeclarationList(node.initializer)) {
        for (const declaration of node.initializer.declarations) hide(declaration.name);
      }
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        const argument = node.arguments[0];
        if (argument && ts.isStringLiteralLikeNode(argument)) dynamic.set(node.pos, checkTarget(argument.text));
        else errors.push(`${name}: unresolved dynamic import`);
      }
      node.forEachChild(inspect);
      if (ts.isPropertyAccessExpression(node)) member(node.expression, node.name.text);
      if (ts.isElementAccessExpression(node) && ts.isStringLiteralLikeNode(node.argumentExpression))
        member(node.expression, node.argumentExpression.text);
      if (ts.isVariableDeclaration(node) && node.initializer && ts.isObjectBindingPattern(node.name))
        for (const item of node.name.elements) {
          const key = item.propertyName ?? item.name;
          if (key && !item.dotDotDotToken && (ts.isIdentifier(key) || ts.isStringLiteralLikeNode(key)))
            member(node.initializer, key.text);
        }
      for (const [key, target] of hidden) namespaces.set(key, target);
    }
    inspect(retained.sourceFile);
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
        "src/primary.ts": "export default function run() {}",
        "src/star.ts": 'export * from "./primary";',
        "src/choice.js": "export const direct = 1;",
        "src/choice/index.ts": "export const nested = 2;",
        "src/typeBarrel.ts": 'export type { Shape } from "./shape";\n',
        "src/typeDefault.ts": 'export type { Shape as default } from "./shape";\n',
        "src/namespace.ts": 'export namespace Only { export interface Item { x: number } }\n',
        "src/valueBarrel.ts": 'export { Shape } from "./shape";\n',
        "src/typeStarBarrel.ts": 'export type * from "./shape";\nexport type * as shapeNamespace from "./shape";\n',
      };
      const checkBarrel = (text: string): string[] =>
        sourceErrors(api, barrelFiles, "src/control.ts", text, packages, new Map());
      assert.deepEqual(checkBarrel('import { Shape } from "./valueBarrel";\n'), []);
      assert.deepEqual(checkBarrel('import type Shape from "./typeDefault";'), []);
      assert.deepEqual(checkBarrel('import Shape from "./typeDefault";'), [
        "src/control.ts: type-only default imported as value from ./typeDefault",
      ]);
      assert.deepEqual(checkBarrel('import { Only } from "./namespace";'), [
        "src/control.ts: type-only export Only imported as value from ./namespace",
      ]);
      assert.deepEqual(checkBarrel('import * as helpers from "./helper"; helpers.typed();'), []);
      assert.deepEqual(checkBarrel('import run from "./primary"; run();'), []);
      assert.deepEqual(checkBarrel('import { direct } from "./choice"; import { nested } from "./choice/index";'), []);
      assert.deepEqual(checkBarrel('import { nested } from "./choice";'),
        ["src/control.ts: missing public export nested from ./choice"]);
      assert.deepEqual(checkBarrel('import run from "./star";'), ["src/control.ts: missing default export from ./star"]);
      assert.deepEqual(checkBarrel('import * as helpers from "./helper"; function f(helpers: {local:number}) { return helpers.local; }'), []);
      for (const local of [
        "{ const helpers = { local: 1 }; void helpers.local; }",
        "function f({ items: [helpers] }) { return helpers.local; }",
        "try {} catch (helpers) { void helpers.local; }",
        "for (const helpers of items) { void helpers.local; }",
        "function f() { class helpers { static local = 1; } return helpers.local; }",
      ]) {
        const imported = 'import * as helpers from "./helper"; ';
        assert.deepEqual(checkBarrel(imported + local + " helpers.typed();"), [], local);
        assert.deepEqual(checkBarrel(imported + local + " helpers.local();"),
          ["src/control.ts: missing runtime member helpers.local"], local);
      }
      for (const access of ['helpers["missing"]', 'const { missing: local } = helpers'])
        assert.deepEqual(checkBarrel('import * as helpers from "./helper"; ' + access),
          ["src/control.ts: missing runtime member helpers.missing"]);
      assert.deepEqual(checkBarrel('import type * as helpers from "./helper"; helpers.typed();'),
        ["src/control.ts: missing runtime member helpers.typed"]);
      assert.deepEqual(checkBarrel('async function f() { (await import("./helper")).missing(); }'),
        ["src/control.ts: missing dynamic member missing"]);
      assert.deepEqual(checkBarrel('import * as helpers from "./helper"; helpers.missing();'), [
        "src/control.ts: missing runtime member helpers.missing",
      ]);
      assert.deepEqual(checkBarrel('async function f() { await import /* entry */ (`./absent`); }'), [
        "src/control.ts: cannot resolve ./absent",
      ]);
      assert.deepEqual(checkBarrel('void import("automovie/src/index");'), [
        "src/control.ts: automovie/src/index is not a published package entry",
      ]);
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
