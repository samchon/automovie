import * as fs from "node:fs";
import * as path from "node:path";
import * as ts from "typescript/ast";
import { API, type RetainedSourceFile } from "typescript/sync";
import { minimatch } from "minimatch";

const K = ts.SyntaxKind;

/** One public operation found by independent source analysis. */
export interface IOperation {
  readonly address: string;
  readonly file: string;
  readonly symbol: string;
}

/** One top-level exposure of a public entry or forwarded module. */
export interface IExposure {
  readonly name: string;
  readonly file: string;
  readonly kind: string;
  readonly value: boolean;
  readonly type: boolean;
  readonly operations: readonly string[];
}

/** Independently traced public entry graph. */
export interface IPublicEntry {
  readonly entry: string;
  readonly exposures: readonly IExposure[];
  readonly operations: readonly string[];
  readonly problems: readonly string[];
}

function isExported(node: ts.Node): boolean {
  return (node as { modifiers?: readonly ts.Node[] }).modifiers
    ?.some((modifier) => modifier.kind === K.ExportKeyword) ?? false;
}

function textOf(name: ts.Node | undefined): string | null {
  return name !== undefined && "text" in name && typeof name.text === "string"
    ? name.text
    : null;
}

function isFunctionType(node: ts.Node | undefined): boolean {
  if (node === undefined) return false;
  if (node.kind === K.FunctionType) return true;
  if (node.kind === K.ParenthesizedType || node.kind === K.OptionalType)
    return isFunctionType((node as { type?: ts.Node }).type);
  if (node.kind === K.UnionType || node.kind === K.IntersectionType)
    return ((node as { types?: readonly ts.Node[] }).types ?? []).some(isFunctionType);
  return false;
}

function isCallableInitializer(node: ts.Node | undefined): boolean {
  return node !== undefined && (ts.isArrowFunction(node) || ts.isFunctionExpression(node));
}

/** Whether an initializer is a callable Proxy wrapping a function expression. */
function isCallableProxy(node: ts.Node | undefined): boolean {
  if (node === undefined || node.kind !== K.NewExpression) return false;
  const expression = (node as { expression?: ts.Node }).expression;
  const args = (node as { arguments?: readonly ts.Node[] }).arguments ?? [];
  return expression !== undefined && textOf(expression) === "Proxy" && isCallableInitializer(args[0]);
}

/** Independently list public operations from one source file. */
export function operationsOf(api: API, file: string, text: string): string[] {
  const retained: RetainedSourceFile = api.createSourceFile(file, text);
  const out: string[] = [];
  const add = (segments: readonly string[]): void => {
    if (segments.every((segment) => segment.length > 0)) out.push(segments.join("."));
  };
  const visit = (statements: readonly ts.Node[], context: readonly string[]): void => {
    const localCallables: Set<string> = new Set();
    for (const statement of statements) {
      if (ts.isFunctionDeclaration(statement) && (statement as { body?: ts.Node }).body !== undefined) {
        const name = textOf((statement as { name?: ts.Node }).name);
        if (name !== null) localCallables.add(name);
      } else if (ts.isVariableStatement(statement)) {
        const list = (statement as { declarationList?: { declarations?: readonly ts.Node[] } }).declarationList;
        for (const declaration of list?.declarations ?? []) {
          const name = textOf((declaration as { name?: ts.Node }).name);
          if (name !== null && isCallableInitializer((declaration as { initializer?: ts.Node }).initializer))
            localCallables.add(name);
        }
      }
    }
    for (const statement of statements) {
      if (ts.isExportDeclaration(statement) && statement.moduleSpecifier === undefined &&
          statement.exportClause !== undefined && ts.isNamedExports(statement.exportClause)) {
        for (const element of statement.exportClause.elements) {
          const sourceName = textOf(element.propertyName) ?? textOf(element.name)!;
          const exportedName = textOf(element.name)!;
          if (localCallables.has(sourceName)) add([...context, exportedName]);
        }
        continue;
      }
      if (!isExported(statement)) continue;
      if (ts.isFunctionDeclaration(statement)) {
        if ((statement as { body?: ts.Node }).body === undefined) continue;
        const name = textOf((statement as { name?: ts.Node }).name);
        if (name !== null) add([...context, name]);
      } else if (ts.isModuleDeclaration(statement)) {
        const name = textOf((statement as { name?: ts.Node }).name);
        const body = (statement as { body?: ts.Node }).body;
        if (name === null || body === undefined || !ts.isModuleBlock(body)) continue;
        visit(body.statements, [...context, name]);
      } else if (ts.isInterfaceDeclaration(statement)) {
        const name = textOf((statement as { name?: ts.Node }).name);
        if (name === null) continue;
        for (const member of (statement as { members?: readonly ts.Node[] }).members ?? []) {
          if (member.kind === K.MethodSignature ||
              (member.kind === K.PropertySignature && isFunctionType((member as { type?: ts.Node }).type))) {
            const memberName = textOf((member as { name?: ts.Node }).name);
            if (memberName !== null) add([...context, name, memberName]);
          }
        }
      } else if (ts.isClassDeclaration(statement)) {
        const name = textOf((statement as { name?: ts.Node }).name);
        if (name === null) continue;
        for (const member of (statement as { members?: readonly ts.Node[] }).members ?? []) {
          const isMethod = member.kind === K.MethodDeclaration;
          const isCallableProperty = member.kind === K.PropertyDeclaration &&
            isFunctionType((member as { type?: ts.Node }).type);
          if (!isMethod && !isCallableProperty) continue;
          const memberName = textOf((member as { name?: ts.Node }).name);
          if (memberName === null) continue;
          const modifiers = (member as { modifiers?: readonly ts.Node[] }).modifiers
            ?.map((modifier) => modifier.kind) ?? [];
          if (modifiers.includes(K.PrivateKeyword) || modifiers.includes(K.ProtectedKeyword)) continue;
          add(modifiers.includes(K.StaticKeyword)
            ? [...context, name, memberName]
            : [...context, name, "prototype", memberName]);
        }
      } else if (ts.isVariableStatement(statement)) {
        const list = (statement as { declarationList?: { declarations?: readonly ts.Node[] } }).declarationList;
        for (const declaration of list?.declarations ?? []) {
          const name = textOf((declaration as { name?: ts.Node }).name);
          if (name === null) continue;
          if (isCallableInitializer((declaration as { initializer?: ts.Node }).initializer))
            add([...context, name]);
        }
      }
    }
  };
  try {
    visit(retained.sourceFile.statements, []);
  } finally {
    retained.dispose();
  }
  return out;
}

/** Match a path against ordered include and `!` exclude globs. */
export function matches(patterns: readonly string[], file: string): boolean {
  let selected = false;
  for (const pattern of patterns) {
    if (pattern.startsWith("!")) {
      if (minimatch(file, pattern.slice(1), { dot: true })) selected = false;
    } else if (minimatch(file, pattern, { dot: true })) selected = true;
  }
  return selected;
}

/** Independently select source files under `src` by the configured patterns. */
export function selectedFiles(home: string, patterns: readonly string[]): string[] {
  const files: string[] = [];
  const walk = (directory: string, relative: string): void => {
    if (!fs.existsSync(directory)) return;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const next = relative.length === 0 ? entry.name : `${relative}/${entry.name}`;
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(full, next);
      else if (/\.[cm]?tsx?$/u.test(entry.name) && matches(patterns, next)) files.push(next);
    }
  };
  walk(path.join(home, "src"), "");
  return files.sort();
}

/** Independently list the public operations of the selected files. */
export function independentOperations(home: string, patterns: readonly string[]): IOperation[] {
  const api: API = new API({ cwd: process.cwd() });
  try {
    return selectedFiles(home, patterns).flatMap((file) =>
      operationsOf(api, file, fs.readFileSync(path.join(home, "src", file), "utf8"))
        .map((symbol): IOperation => ({ address: `src/${file}#${symbol}`, file: `src/${file}`, symbol })),
    );
  } finally {
    api.close();
  }
}

function operationAddresses(home: string, file: string, api: API): string[] {
  const text = fs.readFileSync(path.join(home, "src", file), "utf8");
  return operationsOf(api, file, text).map((symbol) => `src/${file}#${symbol}`);
}


/** Read the public source entry declared by a package manifest. */
function publicEntry(home: string): string {
  const manifestFile = path.join(home, "package.json");
  if (fs.existsSync(manifestFile)) {
    const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8")) as {
      publishConfig?: { exports?: Record<string, { types?: string }> };
    };
    const types = manifest.publishConfig?.exports?.["."]?.types;
    if (types !== undefined)
      return types.replace(/^\.\/lib\//u, "src/").replace(/\.d\.ts$/u, ".ts");
  }
  const fallback = "src/index.ts";
  if (fs.existsSync(path.join(home, fallback))) return fallback;
  throw new Error(`${home} has no public source entry`);
}

function resolveModule(home: string, from: string, specifier: string): string | null {
  if (!specifier.startsWith(".")) return null;
  const base = path.posix.normalize(path.posix.join(path.posix.dirname(from), specifier));
  for (const candidate of [`${base}.ts`, `${base}/index.ts`, base]) {
    const full = path.join(home, "src", candidate);
    if (fs.existsSync(full) && fs.statSync(full).isFile()) return candidate;
  }
  return null;
}

/** Follow the public entry graph and classify every exposed declaration. */
export function publicEntryOperations(home: string): IPublicEntry {
  const api: API = new API({ cwd: process.cwd() });
  const problems: string[] = [];
  const cache: Map<string, Map<string, IExposure>> = new Map();
  try {
    const entryFile = publicEntry(home).replace(/^src\//u, "");
    function exposuresOf(file: string, seen: Set<string> = new Set()): Map<string, IExposure> {
      const cached = cache.get(file);
      if (cached !== undefined) return cached;
      if (seen.has(file)) {
        problems.push(`${file}: export cycle`);
        return new Map();
      }
      seen.add(file);
      const text = fs.readFileSync(path.join(home, "src", file), "utf8");
      const allOps = operationAddresses(home, file, api);
      const matchOps = (name: string): string[] => allOps.filter((address) => {
        const symbol = address.slice(address.indexOf("#") + 1);
        return symbol === name || symbol.startsWith(`${name}.`);
      });
      const retained = api.createSourceFile(file, text);
      const local: Map<string, IExposure> = new Map();
      const exported: Map<string, IExposure> = new Map();
      const addExposure = (name: string, exposure: IExposure): void => {
        exported.set(name, { ...exposure, name });
      };
      try {
        for (const statement of retained.sourceFile.statements) {
          const exportedDeclaration = isExported(statement);
          const statementName = textOf((statement as { name?: ts.Node }).name);
          const makeExposure = (
            name: string,
            kind: string,
            value: boolean,
            type: boolean,
            operations: readonly string[],
          ): IExposure => ({ name, file, kind, value, type, operations });
          if (ts.isFunctionDeclaration(statement) && statementName !== null &&
              (statement as { body?: ts.Node }).body !== undefined) {
            const exposure = makeExposure(statementName, "function", true, false,
              matchOps(statementName));
            local.set(statementName, exposure);
            if (exportedDeclaration) addExposure(statementName, exposure);
          } else if (ts.isInterfaceDeclaration(statement) && statementName !== null) {
            const exposure = makeExposure(statementName, "interface", false, true,
              matchOps(statementName));
            local.set(statementName, exposure);
            if (exportedDeclaration) addExposure(statementName, exposure);
          } else if (ts.isTypeAliasDeclaration(statement) && statementName !== null) {
            const exposure = makeExposure(statementName, "type", false, true, []);
            local.set(statementName, exposure);
            if (exportedDeclaration) addExposure(statementName, exposure);
          } else if (ts.isClassDeclaration(statement) && statementName !== null) {
            const exposure = makeExposure(statementName, "class", true, true,
              matchOps(statementName));
            local.set(statementName, exposure);
            if (exportedDeclaration) addExposure(statementName, exposure);
          } else if (ts.isEnumDeclaration(statement) && statementName !== null) {
            const exposure = makeExposure(statementName, "enum", true, true, []);
            local.set(statementName, exposure);
            if (exportedDeclaration) addExposure(statementName, exposure);
          } else if (ts.isModuleDeclaration(statement) && statementName !== null) {
            const exposure = makeExposure(statementName, "namespace", true, true,
              matchOps(statementName));
            local.set(statementName, exposure);
            if (exportedDeclaration) addExposure(statementName, exposure);
          } else if (ts.isVariableStatement(statement)) {
            const list = (statement as { declarationList?: { declarations?: readonly ts.Node[] } }).declarationList;
            for (const declaration of list?.declarations ?? []) {
              const name = textOf((declaration as { name?: ts.Node }).name);
              if (name === null) continue;
              const initializer = (declaration as { initializer?: ts.Node }).initializer;
              const callable = isCallableInitializer(initializer);
              const callableProxy = isCallableProxy(initializer);
              const exposure = makeExposure(
                name,
                callable ? "function" : callableProxy ? "callable-proxy" : "data",
                true,
                false,
                callable ? matchOps(name) : [],
              );
              local.set(name, exposure);
              if (exportedDeclaration) addExposure(name, exposure);
            }
          } else if (ts.isExportDeclaration(statement)) {
            const specifier = statement.moduleSpecifier;
            const target = specifier !== undefined && ts.isStringLiteral(specifier)
              ? resolveModule(home, file, specifier.text)
              : null;
            if (specifier !== undefined && ts.isStringLiteral(specifier) && target === null) {
              problems.push(`${file}: export target ${specifier.text} is unresolved`);
              continue;
            }
            const source: Map<string, IExposure> = target === null
              ? local
              : exposuresOf(target, new Set(seen));
            const clause = statement.exportClause;
            if (clause !== undefined && ts.isNamedExports(clause)) {
              for (const element of clause.elements) {
                const sourceName = textOf(element.propertyName) ?? textOf(element.name)!;
                const exportedName = textOf(element.name)!;
                const found = source.get(sourceName);
                if (found === undefined) {
                  problems.push(`${file}: export ${exportedName} source ${sourceName} is missing`);
                  continue;
                }
                addExposure(exportedName, {
                  ...found,
                  name: exportedName,
                  file: found.file,
                  kind: found.kind === "data" || found.kind === "type" ? found.kind : "alias",
                  operations: target === null && found.kind === "function"
                    ? matchOps(exportedName)
                    : found.operations,
                });
              }
            } else if (clause === undefined && target !== null) {
              for (const [name, exposure] of source) {
                if (exported.has(name) && exported.get(name)!.file !== exposure.file)
                  problems.push(`${file}: ambiguous export ${name}`);
                else addExposure(name, exposure);
              }
            } else if (clause !== undefined && ts.isNamespaceExport(clause)) {
              const name = textOf(clause.name)!;
              addExposure(name, {
                name, file, kind: "namespace-export", value: true, type: true,
                operations: [...source.values()].flatMap((exposure) => exposure.operations),
              });
            }
          }
        }
      } finally {
        retained.dispose();
      }
      const frozen: Map<string, IExposure> = exported;
      cache.set(file, frozen);
      return frozen;
    }
    const exposures = [...exposuresOf(entryFile).values()];
    const operations = [...new Set(exposures.flatMap((exposure) => exposure.operations))].sort();
    return { entry: `src/${entryFile}`, exposures, operations, problems };
  } finally {
    api.close();
  }
}

/** GitHub's heading anchor for a Markdown heading. */
export function slug(heading: string): string {
  return heading.trim().toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s+/gu, "-");
}
