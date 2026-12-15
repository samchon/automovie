import path from "node:path";
import * as ts from "typescript/unstable/ast";
import {
  SymbolFlags,
  type Checker,
  type Project,
  type Symbol as ExportedSymbol,
} from "typescript/unstable/sync";

export interface ISdkInventory {
  errors: string[];
  privateDeclarations: string[];
  internalAliases: string[];
  publicFiles: number;
  rootExports: number;
}

/** Compare declaration identities, including merged namespaces and renamed exports. */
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
  const checker: Checker = project.checker;
  const reachable: Set<number> = new Set();
  const publicFiles: ts.SourceFile[] = [];
  const localNames: ts.Node[] = [];
  const references: ts.StringLiteralLikeNode[] = [];
  const exported: Set<number> = new Set();
  const declarations: boolean = path.basename(directory) === "lib";
  const root: string = declarations ? "index.d.ts" : "index.ts";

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
      const relative: string = relativePath(directory, declaration.path);
      if (relative.startsWith("../")) continue;
      if (
        isTest(relative) ||
        relative.startsWith("executable/") ||
        bins.includes(relative) ||
        (declarations && !shipped(files, "lib/" + relative))
      )
        result.errors.push(`${relative} exposes ${symbol.name} through the SDK`);
      if (relative.startsWith("internal/"))
        result.internalAliases.push(`${relative} as ${symbol.name}`);
    }
    if (target.flags & SymbolFlags.Module)
      for (const member of checker.getExportsOfModule(target)) visit(member);
  }

  for (const entry of new Set([root, ...entries])) {
    if (declarations && !shipped(files, "lib/" + entry))
      result.errors.push(`Excluded declaration entry ${entry}`);
    if (isTest(entry) || entry.startsWith("internal/") || bins.includes(entry))
      result.errors.push(`Invalid SDK entry ${entry}`);
    const source: ts.SourceFile | undefined = project.program.getSourceFile(
      path.join(directory, entry),
    );
    const symbol: ExportedSymbol | undefined = source && checker.getSymbolAtLocation(source);
    if (!symbol) {
      result.errors.push(`Missing module ${entry}`);
      continue;
    }
    if (entry === root) {
      const members: readonly ExportedSymbol[] = checker.getExportsOfModule(symbol);
      result.rootExports = members.length;
      for (const member of members) visit(member);
    }
  }
  for (const file of project.program.getSourceFileNames()) {
    const relative: string = relativePath(directory, file);
    if (relative.startsWith("../") || path.isAbsolute(relative)) continue;
    if (declarations && !shipped(files, "lib/" + relative)) continue;
    if (isTest(relative) || relative.startsWith("executable/") || bins.includes(relative)) {
      if (declarations && !entries.includes(relative))
        result.errors.push(`Unexpected declaration ${relative}`);
      continue;
    }
    if (relative.startsWith("internal/")) continue;
    const source: ts.SourceFile = project.program.getSourceFile(file)!;
    publicFiles.push(source);
    for (const reference of source.imports)
      if (
        ts.isStringLiteralLikeNode(reference) &&
        reference.text.startsWith(".") &&
        (declarations || ts.isExportDeclaration(reference.parent))
      )
        references.push(reference);
    for (const statement of source.statements) collectNames(statement, localNames);
  }
  // A missing star export contributes no symbols to getExportsOfModule.
  const modules: (ExportedSymbol | undefined)[] = checker.getSymbolAtLocation(references);
  for (const [index, reference] of references.entries()) {
    const target: string | undefined = modules[index]?.declarations[0]?.path;
    if (!target || (declarations && !shipped(files, "lib/" + relativePath(directory, target))))
      result.errors.push(`${location(directory, reference)} cannot resolve ${reference.text}`);
  }
  result.publicFiles = publicFiles.length;
  for (const symbol of checker.getSymbolAtLocation(publicFiles)) {
    if (!symbol) continue;
    for (const member of checker.getExportsOfModule(symbol)) {
      const target: ExportedSymbol = resolve(member);
      if (checker.isUnknownSymbol(target)) {
        const alias: ts.Node | undefined = member.declarations[0]?.resolve();
        if (alias && alias.getSourceFile().path === symbol.declarations[0]?.path)
          result.errors.push(`${location(directory, alias)} cannot resolve ${member.name}`);
        continue;
      }
      if (exported.has(target.id)) continue;
      exported.add(target.id);
      if (!reachable.has(target.id)) {
        const source: string = target.declarations[0]?.resolve()?.getSourceFile().fileName
          ?? symbol.declarations[0]!.path;
        result.errors.push(`${relativePath(directory, source)} exports ${member.name} outside the root`);
      }
    }
  }
  const symbols: (ExportedSymbol | undefined)[] = checker.getSymbolAtLocation(localNames);
  for (const [index, name] of localNames.entries()) {
    const symbol: ExportedSymbol | undefined = symbols[index];
    if (!symbol || reachable.has(symbol.id) || exported.has(symbol.id)) continue;
    const parent: ts.Node = ts.isVariableDeclaration(name.parent)
      ? name.parent.parent.parent
      : name.parent;
    if ("modifierFlags" in parent && (Number(parent.modifierFlags) & ts.ModifierFlags.Export))
      continue;
    result.privateDeclarations.push(location(directory, name) + " " + name.getText());
  }
  return result;
}

/** The workspace ships complete lib trees with exact file and directory exclusions. */
function shipped(files: readonly string[], file: string): boolean {
  return !files.some((pattern: string): boolean =>
    pattern.startsWith("!") &&
    (file === pattern.slice(1) || file.startsWith(pattern.slice(1) + "/")),
  );
}

/** Only module and namespace declarations belong to the SDK layout. */
function collectNames(statement: ts.Statement, names: ts.Node[]): void {
  if (ts.isVariableStatement(statement)) {
    for (const declaration of statement.declarationList.declarations)
      collectBinding(declaration.name, names);
  } else if (ts.isModuleDeclaration(statement)) {
    names.push(statement.name);
    const body: ts.ModuleBody | undefined = statement.body;
    if (body && ts.isModuleBlock(body))
      for (const child of body.statements) collectNames(child, names);
    else if (body) collectNames(body, names);
  } else if (
    ts.isClassDeclaration(statement) || ts.isFunctionDeclaration(statement) ||
    ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement) ||
    ts.isEnumDeclaration(statement)
  ) {
    if (statement.name) names.push(statement.name);
  }
}

function collectBinding(name: ts.BindingName, names: ts.Node[]): void {
  if (ts.isIdentifier(name)) names.push(name);
  else
    for (const element of name.elements)
      if (ts.isBindingElement(element)) collectBinding(element.name, names);
}

/** Inspect actual module references, including dynamic imports and import types in tests. */
export function crossPackageImports(root: string, source: ts.SourceFile): string[] {
  const errors: string[] = [];
  const owner: string | undefined = packageName(root, source.fileName);
  for (const node of source.imports) {
    if (!ts.isStringLiteralLikeNode(node) || !node.text.startsWith(".")) continue;
    const target: string = path.resolve(path.dirname(source.fileName), node.text);
    const other: string | undefined = packageName(root, target);
    if (other && other !== owner)
      errors.push(`${location(root, node)} imports ${node.text}`);
  }
  return errors;
}

function packageName(root: string, file: string): string | undefined {
  return /^packages\/([^/]+)\/src(?:\/|$)/u.exec(relativePath(root, file))?.[1];
}

function isTest(file: string): boolean {
  return file.startsWith("internal/test/") || /\.test\.(?:d\.)?[cm]?tsx?$/u.test(file);
}

function relativePath(directory: string, file: string): string {
  return path.relative(directory, file).split(path.sep).join("/");
}

function location(directory: string, node: ts.Node): string {
  const file: ts.SourceFile = node.getSourceFile();
  const line: number = file.getLineAndCharacterOfPosition(node.getStart()).line + 1;
  return `${relativePath(directory, file.fileName)}:${line}`;
}
