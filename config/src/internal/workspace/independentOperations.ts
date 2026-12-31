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
  if (node.kind === K.ParenthesizedType || node.kind === K.OptionalType || node.kind === K.NonNullableType)
    return isFunctionType((node as { type?: ts.Node }).type);
  if (node.kind === K.UnionType || node.kind === K.IntersectionType)
    return ((node as { types?: readonly ts.Node[] }).types ?? []).some(isFunctionType);
  return false;
}

/** Independently list public operations from one source file. */
export function operationsOf(api: API, file: string, text: string): string[] {
  const retained: RetainedSourceFile = api.createSourceFile(file, text);
  const out: string[] = [];
  const add = (segments: readonly string[]): void => {
    if (segments.every((segment) => segment.length > 0)) out.push(segments.join("."));
  };
  const visit = (statements: readonly ts.Node[], context: readonly string[]): void => {
    for (const statement of statements) {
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
          const initializer = (declaration as { initializer?: ts.Node }).initializer;
          if (initializer !== undefined &&
              (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer)))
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

/** Read the H1 owner headings of all predicate mirrors. */
export function predicateHeadings(home: string): Set<string> {
  const headings: Set<string> = new Set();
  const walk = (directory: string): void => {
    if (!fs.existsSync(directory)) return;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".md"))
        for (const line of fs.readFileSync(full, "utf8").split(/\r?\n/u)) {
          const match = /^# (src\/\S+\.ts#\S+)\s*$/u.exec(line);
          if (match) headings.add(match[1]!);
        }
    }
  };
  walk(path.join(home, "predicate"));
  return headings;
}

/** GitHub's heading anchor for a Markdown heading. */
export function slug(heading: string): string {
  return heading.trim().toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s+/gu, "-");
}
