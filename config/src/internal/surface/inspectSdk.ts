import path from "node:path";
import * as ts from "typescript/ast";
import {
  SymbolFlags,
  type Checker,
  type Symbol as ExportedSymbol,
  type Project,
} from "typescript/sync";

import { classifySource } from "../workspace/classifySource.ts";
import type { ISdkInventory } from "./ISdkInventory";
import { collectDeclaredNames } from "./collectDeclaredNames.ts";
import { prepareSdkShipped } from "./prepareSdkShipped.ts";
import { sdkRelativePath } from "./sdkRelativePath.ts";
import { sdkSourceLocation } from "./sdkSourceLocation.ts";

/** Compare symbol identities, including merged namespaces and renamed exports. */
export function inspectSdk(
  project: Project,
  directory: string,
  entries: readonly string[],
  bins: readonly string[],
  files: readonly string[],
): ISdkInventory {
  const result: ISdkInventory = {
    errors: [],
    privateDeclarations: [],
    internalAliases: [],
    publicFiles: 0,
    rootExports: 0,
  };
  const shipped: (file: string) => boolean = prepareSdkShipped(files);
  const entrySet: ReadonlySet<string> = new Set(entries);
  const binSet: ReadonlySet<string> = new Set(bins);
  const hasExcludedSource: boolean = files.some(
    (pattern: string): boolean => pattern.startsWith("!src/"),
  );
  const checker: Checker = project.checker;
  const reachable: Set<number> = new Set();
  const publicFiles: ts.SourceFile[] = [];
  const localNames: ts.Node[] = [];
  const references: ts.StringLiteralLikeNode[] = [];
  const exported: Set<number> = new Set();
  const declarations: boolean = path.basename(directory) === "lib";
  const root: string = declarations ? "index.d.ts" : "index.ts";
  const prefix: string = declarations ? "lib/" : "src/";

  function resolve(symbol: ExportedSymbol): ExportedSymbol {
    return symbol.flags & SymbolFlags.Alias
      ? checker.getAliasedSymbol(symbol)
      : symbol;
  }

  function visit(symbol: ExportedSymbol): void {
    const target: ExportedSymbol = resolve(symbol);
    if (reachable.has(target.id)) return;
    reachable.add(target.id);
    for (const declaration of target.declarations) {
      const relative: string = sdkRelativePath(directory, declaration.path);
      if (relative.startsWith("../")) continue;
      if (
        classifySource(prefix + relative) !== "source" ||
        binSet.has(relative) ||
        !shipped(prefix + relative)
      )
        result.errors.push(`${relative} exposes ${symbol.name} through the SDK`);
      if (relative.startsWith("internal/"))
        result.internalAliases.push(`${relative} as ${symbol.name}`);
    }
    if (target.flags & SymbolFlags.Module)
      for (const member of checker.getExportsOfModule(target)) visit(member);
  }

  /** Whether a declaration stands in a published entry that is no index. */
  function isProgram(relative: string): boolean {
    return entrySet.has(relative) && !INDEX_MODULE.test(path.posix.basename(relative));
  }

  for (const entry of new Set([root, ...entries])) {
    if (declarations && !shipped("lib/" + entry))
      result.errors.push(`Excluded declaration entry ${entry}`);
    // A published entry may be a program that the package offers.
    if (
      ["test", "fixture"].includes(classifySource(prefix + entry)) ||
      entry.startsWith("internal/") ||
      binSet.has(entry)
    )
      result.errors.push(`Invalid SDK entry ${entry}`);
    const source: ts.SourceFile | undefined = project.program.getSourceFile(
      path.join(directory, entry),
    );
    const symbol: ExportedSymbol | undefined = source &&
      checker.getSymbolAtLocation(source);
    if (!symbol) {
      result.errors.push(`Missing module ${entry}`);
      continue;
    }
    if (entry === root) {
      const members: readonly ExportedSymbol[] = checker.getExportsOfModule(
        symbol,
      );
      result.rootExports = members.length;
      for (const member of members) visit(member);
    }
  }
  for (const file of project.program.getSourceFileNames()) {
    const relative: string = sdkRelativePath(directory, file);
    if (relative.startsWith("../") || path.isAbsolute(relative)) continue;
    if (!shipped(prefix + relative)) continue;
    if (
      classifySource(prefix + relative) !== "source" ||
      binSet.has(relative)
    ) {
      if (declarations && !entrySet.has(relative))
        result.errors.push(`Unexpected declaration ${relative}`);
      continue;
    }
    const source: ts.SourceFile = project.program.getSourceFile(file)!;
    // A public entry may require an excluded file through several private
    // modules. Check those edges without treating private names as exports.
    for (const reference of source.imports)
      if (
        ts.isStringLiteralLikeNode(reference) &&
        reference.text.startsWith(".") &&
        (declarations || hasExcludedSource ||
          ts.isExportDeclaration(reference.parent))
      )
        references.push(reference);
    if (relative.startsWith("internal/")) continue;
    publicFiles.push(source);
    for (const statement of source.statements)
      collectDeclaredNames(statement, localNames);
  }
  // A missing star export contributes no symbols to getExportsOfModule.
  const modules: (ExportedSymbol | undefined)[] = checker.getSymbolAtLocation(
    references,
  );
  for (const [index, reference] of references.entries()) {
    const target: string | undefined = modules[index]?.declarations[0]?.path;
    if (!target || !shipped(prefix + sdkRelativePath(directory, target)))
      result.errors.push(`${sdkSourceLocation(directory, reference)} cannot resolve ${reference.text}`);
  }
  result.publicFiles = publicFiles.length;
  for (const [fileIndex, symbol] of checker.getSymbolAtLocation(publicFiles).entries()) {
    if (!symbol) continue;
    const fileName: string = publicFiles[fileIndex]!.fileName;
    for (const member of checker.getExportsOfModule(symbol)) {
      const target: ExportedSymbol = resolve(member);
      if (checker.isUnknownSymbol(target)) {
        const alias: ts.Node | undefined = member.declarations[0]?.resolve();
        if (
          alias &&
          alias.getSourceFile().path === symbol.declarations[0]?.path
        )
          result.errors.push(`${sdkSourceLocation(directory, alias)} cannot resolve ${member.name}`);
        continue;
      }
      if (exported.has(target.id)) continue;
      exported.add(target.id);
      // A program is published by its own path, so what it declares itself needs
      // no way through the root. What it passes on from another file does.
      const module: string | undefined = symbol.declarations[0]?.path;
      if (
        module !== undefined &&
        isProgram(sdkRelativePath(directory, fileName)) &&
        target.declarations.every(({ path: file }): boolean => file === module)
      )
        continue;
      if (!reachable.has(target.id)) {
        const source: string = target.declarations[0]?.resolve()?.getSourceFile().fileName
          ?? symbol.declarations[0]!.path;
        result.errors.push(
          `${sdkRelativePath(directory, source)} exports ${member.name} outside the root`,
        );
      }
    }
  }
  const symbols: (ExportedSymbol | undefined)[] = checker.getSymbolAtLocation(
    localNames,
  );
  for (const [index, name] of localNames.entries()) {
    const symbol: ExportedSymbol | undefined = symbols[index];
    if (!symbol || reachable.has(symbol.id) || exported.has(symbol.id))
      continue;
    const parent: ts.Node = ts.isVariableDeclaration(name.parent)
      ? name.parent.parent.parent
      : name.parent;
    if (
      "modifierFlags" in parent &&
      (Number(parent.modifierFlags) &
      ts.ModifierFlags.Export)
    )
      continue;
    result.privateDeclarations.push(
      sdkSourceLocation(directory, name) + " " + name.getText(),
    );
  }
  return result;
}

const INDEX_MODULE: RegExp = /^index\.(?:d\.)?[cm]?tsx?$/u;
