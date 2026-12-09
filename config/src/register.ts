/*
 * Run workspace TypeScript on plain Node with no compiler, plugin or cache:
 * `node --require @automovie/config/register <entry>.ts` from a package that
 * depends on `@automovie/config`, or `node --require ./config/src/register.ts
 * <entry>.ts` from the repository root.
 *
 * esbuild transforms each TypeScript file in memory as Node loads it, into the
 * CommonJS that `config/tsconfig.json` emits: each file stays its own module
 * with its `__dirname` and `__filename`, and `import()` becomes `require`. A
 * file Node loads as an ES module, such as `.mts` or `.ts` under `"type":
 * "module"`, stays one. The test program's ttsc watch owns type checking.
 *
 * Node strips this file's types and loads it as CommonJS because it holds no
 * runtime `import` or `export` statement; one would make it an ES module
 * without `require`. The closing `export type {}` only makes TypeScript check
 * the file as a module, and Node erases it.
 */
const esbuild: typeof import("esbuild") = require("esbuild");
const fs: typeof import("node:fs") = require("node:fs");
const nodeModule: typeof import("node:module") = require("node:module");
const url: typeof import("node:url") = require("node:url");

// CommonJS resolution tries each registered extension, so `./audio` finds
// `./audio/index.ts`. Node's `.js` handler already passes TypeScript through
// the load hook below.
for (const extension of [".ts", ".tsx"])
  require.extensions[extension] ??= require.extensions[".js"];

nodeModule.registerHooks({
  load(address, context, next) {
    if (!address.startsWith("file:") || !/\.(?:[cm]?ts|tsx)$/.test(address))
      return next(address, context);
    const file: string = url.fileURLToPath(address);
    const esm: boolean = context.format === "module-typescript";
    if (!esm && !context.conditions.includes("require"))
      return { format: "module", source: facade(file), shortCircuit: true };
    const output: import("esbuild").TransformResult = esbuild.transformSync(
      fs.readFileSync(file, "utf8"),
      {
        loader: file.endsWith(".tsx") ? "tsx" : "ts",
        format: esm ? "esm" : "cjs",
        // Node's ES module resolver tries no extension or index file, so the
        // CommonJS output lowers `import()` to `require` as TypeScript does.
        supported: { "dynamic-import": esm },
        platform: "node",
        jsx: "automatic",
        sourcefile: file,
        sourcemap: "inline",
      },
    );
    return {
      format: esm ? "module" : "commonjs",
      source: output.code,
      shortCircuit: true,
    };
  },
});
process.setSourceMapsEnabled(true);

/*
 * The ES module an `import` of a CommonJS-transformed file receives.
 *
 * Node names a CommonJS module's exports by reading its source, and follows
 * `export *` only into JavaScript files, so a barrel of TypeScript files would
 * lose those names. Loading the file through `require` names them exactly and
 * keeps the one instance in the CommonJS cache; `default` is `module.exports`,
 * as Node gives it.
 */
function facade(file: string): string {
  const loaded: Record<string, unknown> = require(file);
  const lines: string[] = [
    'import { createRequire } from "node:module";',
    `const loaded = createRequire(${JSON.stringify(file)})(${JSON.stringify(file)});`,
    "export default loaded;",
  ];
  Object.keys(loaded)
    .filter((name: string): boolean => name !== "default")
    .forEach((name: string, index: number): void => {
      lines.push(
        `const name${index} = loaded[${JSON.stringify(name)}];`,
        `export { name${index} as ${JSON.stringify(name)} };`,
      );
    });
  return lines.join("\n");
}

export type {};
