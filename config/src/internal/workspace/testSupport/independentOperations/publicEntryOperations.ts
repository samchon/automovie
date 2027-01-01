import * as fs from "node:fs";
import * as path from "node:path";
import * as ts from "typescript/ast";
import { API } from "typescript/sync";

const K = ts.SyntaxKind;

import type { IExposure } from "./IExposure.ts";
import type { IPublicEntry } from "./IPublicEntry.ts";
import { operationsOf } from "./operationsOf.ts";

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

