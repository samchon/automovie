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
  // A type-only edge may carry interface signatures but never a runtime alias.
  const contracts = new Set<string>();
  const isContract = (address: string): boolean => contracts.has(address);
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
      const retained = api.createSourceFile(file, text);
      const imports = new Map<string, { specifier: string; name: string }>();
      for (const item of retained.sourceFile.statements) {
        if (!ts.isImportDeclaration(item) || !ts.isStringLiteral(item.moduleSpecifier)) continue;
        const clause = item.importClause;
        const bindings = clause?.namedBindings;
        if (!bindings || ts.isNamespaceImport(bindings) || clause?.phaseModifier === K.TypeKeyword) continue;
        for (const binding of bindings.elements)
          if (!binding.isTypeOnly) imports.set(binding.name.text, {
            specifier: item.moduleSpecifier.text, name: (binding.propertyName ?? binding.name).text,
          });
      }
      // Merged function namespaces can publish a sibling function by identity.
      // Only a direct, unshadowed value import establishes that binding.
      function aliasesOf(body: ts.ModuleBlock): Map<string, string> {
        const aliases = new Map<string, string>();
        const shadowed = new Set<string>();
        for (const member of body.statements) {
          if (ts.isVariableStatement(member)) {
            for (const variable of member.declarationList.declarations)
              if (ts.isIdentifier(variable.name)) shadowed.add(variable.name.text);
          } else if (ts.isFunctionDeclaration(member) || ts.isClassDeclaration(member) ||
                     ts.isModuleDeclaration(member) || ts.isEnumDeclaration(member)) {
            const name = textOf(member.name);
            if (name !== null) shadowed.add(name);
          }
        }
        for (const member of body.statements) {
          if (!isExported(member) || !ts.isVariableStatement(member) ||
              !(member.declarationList.flags & ts.NodeFlags.Const)) continue;
          for (const variable of member.declarationList.declarations) {
            const value = variable.initializer;
            if (!ts.isIdentifier(variable.name) || !value || !ts.isIdentifier(value) || shadowed.has(value.text)) continue;
            const binding = imports.get(value.text);
            if (!binding) continue;
            const target = resolveModule(home, file, binding.specifier);
            if (!target) continue;
            const definition = exposuresOf(target, new Set(seen)).get(binding.name);
            if (definition?.value && definition.kind === "function" && definition.operations.length === 1)
              aliases.set(variable.name.text, definition.operations[0]!);
          }
        }
        return aliases;
      }
      const local: Map<string, IExposure> = new Map();
      const exported: Map<string, IExposure> = new Map();
      const addExposure = (name: string, exposure: IExposure): void => {
        exported.set(name, { ...exposure, name });
      };
      try {
        const byName = new Map<string, string[]>();
        const matchOps = (name: string): string[] => byName.get(name) ?? [];
        const address = (symbol: string): string => `src/${file}#${symbol}`;
        const values = new Set<string>();
        for (const symbol of operationsOf(retained.sourceFile.statements, (member, fromInterface) => {
          if (fromInterface) contracts.add(address(member));
          else values.add(address(member));
        })) {
          const name = symbol.split(".", 1)[0]!;
          const list = matchOps(name);
          list.push(address(symbol));
          byName.set(name, list);
        }
        for (const value of values)
          if (contracts.delete(value)) problems.push(`Ambiguous interface and runtime operation: ${value}`);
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
            // The merged namespace already includes all signatures in this file.
            if (local.get(statementName)?.kind === "namespace") continue;
            const exposure = makeExposure(statementName, "interface", false, true,
              matchOps(statementName).filter(isContract));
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
            const aliases = statement.body && ts.isModuleBlock(statement.body)
              ? aliasesOf(statement.body) : new Map<string, string>();
            const exposure = {
              ...makeExposure(statementName, "namespace", true, true,
                [...matchOps(statementName), ...aliases.values()]),
              aliases,
            };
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
            const forwarded = (entry: IExposure, typeOnly: boolean): IExposure =>
              typeOnly
                ? { ...entry, value: false, type: true, operations: entry.operations.filter(isContract), aliases: new Map() }
                : entry;
            if (clause !== undefined && ts.isNamedExports(clause)) {
              for (const element of clause.elements) {
                const sourceName = textOf(element.propertyName) ?? textOf(element.name)!;
                const exportedName = textOf(element.name)!;
                const found = source.get(sourceName);
                if (found === undefined) {
                  problems.push(`${file}: export ${exportedName} source ${sourceName} is missing`);
                  continue;
                }
                addExposure(exportedName, forwarded({
                  ...found,
                  name: exportedName,
                  file: found.file,
                  kind: found.kind === "data" || found.kind === "type" ? found.kind : "alias",
                  operations: target === null && found.kind === "function"
                    ? matchOps(exportedName)
                    : found.operations,
                }, statement.isTypeOnly || element.isTypeOnly));
              }
            } else if (clause === undefined && target !== null) {
              for (const [name, exposure] of source) {
                if (exported.has(name) && exported.get(name)!.file !== exposure.file)
                  problems.push(`${file}: ambiguous export ${name}`);
                else addExposure(name, forwarded(exposure, statement.isTypeOnly));
              }
            } else if (clause !== undefined && ts.isNamespaceExport(clause)) {
              const name = textOf(clause.name)!;
              const aliases = new Map<string, string>();
              if (!statement.isTypeOnly)
                for (const [parent, child] of source)
                  for (const [member, owner] of child.aliases ?? [])
                    aliases.set(parent + "." + member, owner);
              addExposure(name, {
                name, file, kind: "namespace-export", value: !statement.isTypeOnly, type: true, aliases,
                operations: [...source.values()].flatMap((child) =>
                  statement.isTypeOnly ? child.operations.filter(isContract) : child.operations),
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

