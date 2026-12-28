import * as ts from "typescript/ast";
import type { API } from "typescript/sync";

/** Check file and file#case citations in satisfied declaration clauses. Missing work can be named in a false clause. */
export function statementCitationErrors(
  api: API,
  statement: string,
  readTest: (file: string) => string | undefined,
): string[] {
  const errors: string[] = [];
  for (const clause of statement.split(/^## @evidence /gmu)) {
    if (!/^- satisfied: true\s*$/mu.test(clause)) continue;
    for (const match of clause.matchAll(/(?:^|[\s(\x60])((?:packages\/[\w-]+\/)?src\/[\w/.-]+\.test\.tsx?)(?:#([^\x60\r\n]+))?/gmu)) {
      const file = match[1]!;
      const title = match[2];
      const source = file.split("/").includes("..") ? undefined : readTest(file);
      if (source === undefined) errors.push("Missing test file " + file);
      else if (title !== undefined) {
        const parsed = api.createSourceFile(file, source);
        try {
          if (!hasCase(parsed.sourceFile, title)) errors.push("Missing case " + file + "#" + title);
        } finally {
          parsed.dispose();
        }
      }
    }
  }
  return errors;
}

/** A title in a comment, string, skipped suite or skipped case is not a registration. */
function hasCase(node: ts.Node, title: string): boolean {
  if (ts.isCallExpression(node)) {
    let target = node.expression;
    while (ts.isPropertyAccessExpression(target)) {
      if (!ts.isIdentifier(target.name) || !["concurrent", "sequential", "only"].includes(target.name.text))
        return false;
      target = target.expression;
    }
    if (ts.isIdentifier(target) && (target.text === "test" || target.text === "it")) {
      const name = node.arguments[0];
      return node.arguments.length > 1 && !!name && ts.isStringLiteralLikeNode(name) && name.text === title;
    }
  }
  return node.forEachChild((child) => hasCase(child, title) || undefined) === true;
}
