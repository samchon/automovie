import * as ts from "typescript/ast";
import type { API, RetainedSourceFile } from "typescript/sync";

const K = ts.SyntaxKind;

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

