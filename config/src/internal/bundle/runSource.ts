import * as fs from "node:fs";
import {
  registerHooks,
  type ResolveFnOutput,
  type ResolveHookContext,
} from "node:module";
import * as path from "node:path";
import { pathToFileURL } from "node:url";

import { bundleTests } from "./bundleTests.ts";
import { loadEsbuild } from "./loadEsbuild.ts";
import { removeAbandonedRuns } from "./removeAbandonedRuns.ts";
import { removeRunFolder } from "./removeRunFolder.ts";
import { workspaceEntries } from "./workspaceEntries.ts";

/**
 * Run a TypeScript program of the workspace from its current sources.
 *
 * One esbuild pass bundles the program with every workspace package its package
 * reaches. A package the program loads by name while it runs is served from the
 * same bundle, so each module keeps one instance. Runs share no output and wait
 * for no lock.
 *
 * @param root The folder of the package that runs the program.
 * @param entry The program's file.
 */
export async function runSource(root: string, entry: string): Promise<void> {
  const cacheDir: string = path.join(
    root,
    "node_modules",
    ".cache",
    "automovie",
    "run",
  );
  await removeAbandonedRuns(cacheDir);
  fs.mkdirSync(cacheDir, { recursive: true });
  const outdir: string = fs.mkdtempSync(
    path.join(cacheDir, `bundle-${process.pid}-`),
  );
  process.once("exit", (): void => removeRunFolder(outdir));
  const program: string = fs.realpathSync(entry);
  const bundled: Map<string, string> = await bundleTests(
    root,
    [...new Set([program, ...workspaceEntries(root)])],
    outdir,
    // The program's own answer goes to the standard output.
    (line: string): void => console.error(line),
  );
  await loadEsbuild(root).stop();
  const served: Map<string, string> = new Map(
    [...bundled].map(([source, file]: [string, string]): [string, string] => [
      pathToFileURL(source).href,
      pathToFileURL(file).href,
    ]),
  );
  registerHooks({
    resolve(
      specifier: string,
      context: ResolveHookContext,
      next: (
        specifier: string,
        context?: Partial<ResolveHookContext>,
      ) => ResolveFnOutput,
    ): ResolveFnOutput {
      // The packages publish CommonJS, whose `import()` also takes a file path.
      const resolved: ResolveFnOutput = next(
        context.conditions.includes("import") && path.isAbsolute(specifier)
          ? pathToFileURL(specifier).href
          : specifier,
        context,
      );
      const url: string | undefined = served.get(resolved.url);
      return url === undefined
        ? resolved
        : { url, format: "module", shortCircuit: true };
    },
  });
  // A failure then names the source line instead of the bundle's.
  process.setSourceMapsEnabled(true);
  await import(served.get(pathToFileURL(program).href)!);
}
