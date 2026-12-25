import * as ts from "typescript/ast";

import { collectBindingNames } from "./collectBindingNames.ts";

/** Only module and namespace declarations belong to the SDK layout. */
export function collectDeclaredNames(
  statement: ts.Statement,
  names: ts.Node[],
): void {
  if (ts.isVariableStatement(statement)) {
    for (const declaration of statement.declarationList.declarations)
      collectBindingNames(declaration.name, names);
  } else if (ts.isModuleDeclaration(statement)) {
    names.push(statement.name);
    const body: ts.ModuleBody | undefined = statement.body;
    if (body && ts.isModuleBlock(body))
      for (const child of body.statements) collectDeclaredNames(child, names);
    else if (body && ts.isModuleDeclaration(body))
      collectDeclaredNames(body, names);
  } else if (
    ts.isClassDeclaration(statement) || ts.isFunctionDeclaration(statement) ||
    ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement) ||
    ts.isEnumDeclaration(statement)
  ) {
    if (statement.name) names.push(statement.name);
  }
}
