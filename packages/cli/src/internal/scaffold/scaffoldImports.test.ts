import assert from "node:assert/strict";
import path from "node:path";
import * as ts from "typescript/ast";
import { API } from "typescript/sync";
import { test } from "vitest";

import { AutoMovieCliScaffold } from "../../scaffold/AutoMovieCliScaffold";
import { withGuideExports } from "../test/scaffold/withGuideExports";

type HasExport = (name: string, from?: string) => boolean;

/** Check the imports and re-exports of one generated source text. */
function sourceErrors(
  api: API,
  files: Record<string, string>,
  name: string,
  text: string,
  hasExport: HasExport,
): string[] {
  const retained = api.createSourceFile(name, text);
  const errors: string[] = [];
  try {
    const source = retained.sourceFile;
    const resolveRelative = (specifier: string): string | null => {
      const base: string = path.posix.normalize(
        path.posix.join(path.posix.dirname(name), specifier),
      );
      for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`])
        if (Object.hasOwn(files, candidate)) return candidate;
      return null;
    };
    const checkModule = (
      specifier: string,
      clause: ts.ImportDeclaration["importClause"] | undefined,
      statement: ts.Node,
    ): void => {
      if (specifier.startsWith(".")) {
        if (resolveRelative(specifier) === null)
          errors.push(`${name}: cannot resolve ${specifier}`);
        return;
      }
      if (!specifier.startsWith("@automovie/") && specifier !== "automovie") return;
      const pkg: string = specifier.startsWith("@automovie/")
        ? specifier.split("/").slice(0, 2).join("/")
        : "automovie";
      if (specifier !== pkg) errors.push(`${name}: unpublished package subpath ${specifier}`);
      if (ts.isImportDeclaration(statement) && clause !== undefined) {
        if (clause.name !== undefined && !hasExport("default", pkg))
          errors.push(`${name}: missing default export ${pkg}`);
        const bindings = clause.namedBindings;
        if (bindings !== undefined && ts.isNamedImports(bindings))
          for (const element of bindings.elements) {
            if (element.propertyName !== undefined)
              errors.push(`${name}: named import alias ${element.propertyName.text} as ${element.name.text}`);
            else if (!hasExport(element.name.text, pkg))
              errors.push(`${name}: missing public export ${element.name.text} from ${pkg}`);
          }
      }
      if (ts.isExportDeclaration(statement) && statement.exportClause !== undefined &&
          ts.isNamedExports(statement.exportClause))
        for (const element of statement.exportClause.elements)
          if (!hasExport(element.name.text, pkg))
            errors.push(`${name}: missing public export ${element.name.text} from ${pkg}`);
    };
    for (const statement of source.statements) {
      if ((ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement)) &&
          statement.moduleSpecifier !== undefined &&
          ts.isStringLiteral(statement.moduleSpecifier))
        checkModule(
          statement.moduleSpecifier.text,
          ts.isImportDeclaration(statement) ? statement.importClause : undefined,
          statement,
        );
    }
  } finally {
    retained.dispose();
  }
  return errors;
}

test("every generated scaffold import names a published export without an alias", (): void => {
  for (const kind of ["production", "workspace"] as const) {
    const files: Record<string, string> = AutoMovieCliScaffold.create({
      kind, name: "imports", title: "Imports",
    });
    withGuideExports(files, {}, (hasExport) => {
      const api: API = new API({ cwd: process.cwd() });
      try {
        const errors: string[] = [];
        for (const [file, text] of Object.entries(files))
          if (/\.(?:ts|tsx|mts|cts)$/u.test(file))
            errors.push(...sourceErrors(api, files, file, text, hasExport));
        assert.deepEqual(errors, [], kind);
        assert.deepEqual(
          sourceErrors(api, files, "src/bad.ts",
            'import { AutoMovieCliLint as Lint } from "automovie";\n' +
              'import { MissingExport } from "@automovie/interface";\n' +
              'import * as cli from "automovie";\n', hasExport),
          [
            "src/bad.ts: named import alias AutoMovieCliLint as Lint",
            "src/bad.ts: missing public export MissingExport from @automovie/interface",
          ],
        );
      } finally {
        api.close();
      }
    });
  }
});
