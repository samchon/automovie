import * as ts from "typescript/ast";
import type { API } from "typescript/sync";

/** Resolve each file once per check. Parse only files cited by case name. */
export function testCitationErrors(
  api: API,
  citations: readonly (readonly [file: string, title?: string | undefined])[],
  readTest: (file: string) => string | undefined,
): string[] {
  const errors: string[] = [];
  const files = new Map<string, string | Set<string> | undefined>();
  for (const [file, title] of citations) {
    if (!files.has(file))
      files.set(file, file.split("/").includes("..") ? undefined : readTest(file));
    let entry = files.get(file);
    if (entry === undefined) {
      errors.push("Missing test file " + file);
      continue;
    }
    if (title === undefined) continue;
    if (typeof entry === "string") {
      const parsed = api.createSourceFile(file, entry);
      try {
        entry = new Set<string>();
        collect(parsed.sourceFile, entry);
        files.set(file, entry);
      } finally {
        parsed.dispose();
      }
    }
    if (!entry.has(title)) errors.push("Missing case " + file + "#" + title);
  }
  return errors;
}

/** Ignore comments, string examples, skipped suites and nested test bodies. */
function collect(node: ts.Node, titles: Set<string>): void {
  if (ts.isCallExpression(node)) {
    let target = node.expression;
    if (ts.isCallExpression(target)) return;
    while (ts.isPropertyAccessExpression(target)) {
      if (!ts.isIdentifier(target.name) || !["concurrent", "sequential", "only"].includes(target.name.text))
        return;
      target = target.expression;
    }
    if (ts.isIdentifier(target) && (target.text === "test" || target.text === "it")) {
      const name = node.arguments[0];
      if (node.arguments.length > 1 && name && ts.isStringLiteralLikeNode(name))
        titles.add(name.text);
      return;
    }
  }
  node.forEachChild((child) => collect(child, titles));
}
