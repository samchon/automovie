import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  API,
  JsxEmit,
  ModuleKind,
  SymbolFlags,
  type Symbol,
} from "typescript/sync";
import { parse } from "yaml";

/** Read the published roots behind the installed catalog, including type-only names. */
export function withGuideExports(
  files: Record<string, string>,
  pages: Record<string, string>,
  check: (hasExport: (name: string, from?: string) => boolean) => void,
): void {
  const settings: { catalogs: { automovie: Record<string, string> } } =
    parse(files["pnpm-workspace.yaml"]!);
  const production: {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  } = JSON.parse(files["package.json"]!);
  const cwd = path.resolve(__dirname, "../../../..");
  const entries = new Map<string, string>();
  for (const name of Object.keys(settings.catalogs.automovie)) {
    const automoviePackage: boolean = name === "automovie";
    if (!automoviePackage && !name.startsWith("@automovie/")) continue;
    const root = automoviePackage ? cwd : path.resolve(cwd, "..", name.slice("@automovie/".length));
    const manifest: {
      name: string;
      files: string[];
      publishConfig: { exports: { ".": { types: string } } };
    } = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
    assert.equal(manifest.name, name);
    const types = manifest.publishConfig.exports["."].types;
    const source = types.replace(/^\.\/lib\//u, "src/").replace(/\.d\.ts$/u, ".ts");
    entries.set(name, path.join(root, source));
    // A catalog also offers optional packages that the starter does not install.
    if (!Object.hasOwn(production.dependencies ?? {}, name) &&
        !Object.hasOwn(production.devDependencies ?? {}, name)) continue;
    if (!manifest.files.includes("AGENTS.md")) continue;
    for (const page of fs.globSync(["AGENTS.md", ".agents/skills/**/*.md"], { cwd: root })) {
      const relative = page.replaceAll("\\", "/");
      assert.ok(manifest.files.some((pattern) => path.matchesGlob(relative, pattern)),
        `${name} does not ship ${relative}`);
      pages[`node_modules/${name}/${relative}`] = fs.readFileSync(path.join(root, page), "utf8");
    }
  }
  const api = new API({ cwd });
  try {
    const snapshot = api.createSnapshot({
      createPrograms: [{
        rootFiles: [...entries.values()],
        compilerOptions: {
          module: ModuleKind.CommonJS,
          types: [],
          noLib: true,
          jsx: JsxEmit.ReactJSX,
        },
      }],
    });
    try {
      const project = snapshot.getProjects()[0]!;
      const checker = project.checker;
      const packages = new Map<string, Map<string, Symbol>>();
      for (const [name, file] of entries) {
        const source = project.program.getSourceFile(file);
        const root = source && checker.getSymbolAtLocation(source);
        assert.ok(root, file);
        packages.set(name, new Map(
          checker.getExportsOfModule(root).map((symbol) => [symbol.name, symbol]),
        ));
      }
      check((name, from) => {
        const [owner, ...members] = name.split(".");
        const symbols = from
          ? packages.get(from)
          : [...packages.values()].find((names) => names.has(owner!));
        let symbol = symbols?.get(owner!);
        for (const member of members) {
          if (!symbol) return false;
          if (symbol.flags & SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol);
          if (symbol.flags & SymbolFlags.Module) {
            const exported: Symbol | undefined = checker.getMemberInModuleExports(symbol, member);
            if (exported || !(symbol.flags & SymbolFlags.Interface)) {
              symbol = exported;
              continue;
            }
          }
          symbol = checker.getPropertyOfType(checker.getDeclaredTypeOfSymbol(symbol), member);
        }
        return symbol !== undefined;
      });
    } finally {
      snapshot.dispose();
    }
  } finally {
    api.close();
  }
}
