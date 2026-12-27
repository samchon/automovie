import type * as Esbuild from "esbuild";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import * as path from "node:path";

import { createBundleInputPlugin } from "./createBundleInputPlugin";

/**
 * Bundle a preparation entry, which exports `prepareArchive`, into the script of
 * its child process.
 *
 * A module beside the entry, `<entry>.stages.ts`, may export stages of the
 * preparation. Each stage gets the digest of its own tree-shaken code from the
 * same atomic `esbuild.build` snapshot as the child script (zero TOCTOU drift
 * and full tsconfig/transform fidelity):
 *
 * - When `<entry>.stages.ts` consists solely of direct re-exports from distinct
 *   modules, one atomic `esbuild.build({ splitting: true, format: "esm", metafile: true })`
 *   bundles the harness and each stage's direct target module together so
 *   shared workspace chunks are emitted once, hashes each stage's emitted entry
 *   and transitively imported chunks (failing closed if any non-external chunk
 *   is missing), and links the child CJS script strictly in memory from the
 *   same snapshot.
 * - Otherwise (inline stage definitions or multiple stages from one module),
 *   one atomic CJS `esbuild.build` bundles the harness and each stage entry
 *   separately so statement-level tree-shaking keeps sibling stages isolated.
 *
 * @param sentinel The prefix of the line that reports the archive.
 * @param tell Hears the full paths of the files that decide the script, an absent list of stages too.
 */
export async function bundlePageArchivePreparation(
  esbuild: typeof Esbuild,
  root: string,
  entry: string,
  sentinel: string,
  tell: (files: readonly string[]) => void = () => {},
): Promise<string> {
  const listed: string = entry.replace(/(?=\.[cm]?[jt]sx?$)/u, ".stages");
  tell([listed, __filename]);
  const inputs: Esbuild.Plugin = createBundleInputPlugin(tell);
  const listing: IStageListing | null = listed !== entry && existsSync(listed)
    ? await readStageListing(esbuild, root, listed)
    : null;
  const stages: readonly string[] = listing?.exports ?? [];

  if (stages.length === 0 || listing === null) {
    const { outputFiles } = await esbuild.build({
      absWorkingDir: root,
      stdin: {
        contents: harnessSource(entry, sentinel),
        resolveDir: root,
        loader: "ts",
        sourcefile: "prepare-archive.ts",
      },
      outdir: root,
      bundle: true,
      platform: "node",
      format: "cjs",
      target: "es2022",
      write: false,
      metafile: true,
      logLevel: "silent",
      plugins: [inputs],
    });
    const script: string = outputFiles[0]?.text ?? "";
    return `${script}\nmodule.exports.start({});\n`;
  }

  // Only use ESM code-splitting when every stage is a direct re-export from a
  // distinct module: esbuild splits by file reachability, so stages sharing
  // `<entry>.stages.ts` itself need independent CJS entry tree-shaking to keep
  // sibling stages isolated when one stage's dependency changes.
  if (!listing.distinctReExports) {
    const { outputFiles } = await esbuild.build({
      absWorkingDir: root,
      stdin: {
        contents: harnessSource(entry, sentinel),
        resolveDir: root,
        loader: "ts",
        sourcefile: "prepare-archive.ts",
      },
      entryPoints: stages.map((name: string): { in: string; out: string } => ({
        in: STAGE + name,
        out: STAGE_OUTPUT + name,
      })),
      outdir: root,
      bundle: true,
      platform: "node",
      format: "cjs",
      target: "es2022",
      write: false,
      metafile: true,
      logLevel: "silent",
      plugins: [
        inputs,
        {
          name: "automovie-stages",
          setup(build): void {
            // esbuild reads a filter as a Go expression, and Go has no flag `u`.
            build.onResolve(
              { filter: new RegExp(`^${STAGE}`) },
              ({ path: name }) => ({
                path: name,
                namespace: "automovie-stage",
              }),
            );
            build.onLoad(
              { filter: /./, namespace: "automovie-stage" },
              ({ path: name }) => ({
                contents: `export { ${name.slice(STAGE.length)} } from ${specify(listed)};`,
                resolveDir: root,
              }),
            );
          },
        },
      ],
    });
    const programs: Record<string, string> = {};
    let script: string = "";
    for (const { path: file, text } of outputFiles) {
      const name: string = path.basename(file, ".js");
      if (name.startsWith(STAGE_OUTPUT))
        programs[name.slice(STAGE_OUTPUT.length)] = createHash("sha256")
          .update(text)
          .digest("hex");
      else script = text;
    }
    return `${script}\nmodule.exports.start(${JSON.stringify(programs)});\n`;
  }

  // Single atomic esbuild snapshot covering both the preparation entry and
  // each stage's direct re-export target (bypassing `<entry>.stages.ts` so
  // unrelated stages never share a stage-barrel chunk).
  const listedDir: string = path.dirname(listed);
  const splitResult = await esbuild.build({
    absWorkingDir: root,
    entryPoints: [
      { in: HARNESS_ENTRY, out: HARNESS_OUTPUT },
      ...stages.map((name: string): { in: string; out: string } => ({
        in: STAGE + name,
        out: STAGE_OUTPUT + name,
      })),
    ],
    outdir: root,
    bundle: true,
    splitting: true,
    platform: "node",
    format: "esm",
    target: "es2022",
    write: false,
    metafile: true,
    logLevel: "silent",
    plugins: [
      inputs,
      {
        name: "automovie-stages",
        setup(build): void {
          build.onResolve(
            { filter: new RegExp(`^${HARNESS_ENTRY}$`) },
            ({ path: name }) => ({
              path: name,
              namespace: "automovie-harness",
            }),
          );
          build.onLoad(
            { filter: /./, namespace: "automovie-harness" },
            () => ({
              contents: harnessSource(entry, sentinel),
              resolveDir: root,
              loader: "ts",
            }),
          );
          // esbuild reads a filter as a Go expression, and Go has no flag `u`.
          build.onResolve(
            { filter: new RegExp(`^${STAGE}`) },
            ({ path: name }) => ({
              path: name,
              namespace: "automovie-stage",
            }),
          );
          build.onLoad(
            { filter: /./, namespace: "automovie-stage" },
            ({ path: name }) => {
              const stageName: string = name.slice(STAGE.length);
              const reExport: IStageReExport | undefined =
                listing.reExports.get(stageName);
              if (reExport === undefined)
                throw new Error(`missing stage re-export "${stageName}"`);
              const contents: string =
                reExport.imported === "*"
                  ? `export * as ${reExport.exported} from ${specify(reExport.specifier)};`
                  : reExport.imported === reExport.exported
                    ? `export { ${reExport.exported} } from ${specify(reExport.specifier)};`
                    : `export { ${reExport.imported} as ${reExport.exported} } from ${specify(reExport.specifier)};`;
              return { contents, resolveDir: listedDir };
            },
          );
        },
      },
    ],
  });

  const textByOutput: Map<string, string> = new Map();
  for (const file of splitResult.outputFiles) {
    const rel: string = path.relative(root, file.path).split(path.sep).join(
      "/",
    );
    textByOutput.set(rel, file.text);
  }
  const outputs = splitResult.metafile.outputs;
  const outputByStage: Map<string, string> = new Map();
  let harnessOut: string | undefined;
  for (const outKey of Object.keys(outputs)) {
    const base: string = path.basename(outKey, ".js");
    if (base === HARNESS_OUTPUT) harnessOut = outKey;
    else if (base.startsWith(STAGE_OUTPUT))
      outputByStage.set(base.slice(STAGE_OUTPUT.length), outKey);
  }
  if (harnessOut === undefined || !textByOutput.has(harnessOut))
    throw new Error("preparation bundle produced no harness output");

  const programs: Record<string, string> = {};
  for (const name of stages) {
    const entryOut: string | undefined = outputByStage.get(name);
    if (entryOut === undefined) continue;
    const digest: string | null = digestSplitOutput(
      entryOut,
      outputs,
      textByOutput,
    );
    // Fail closed: omit any stage whose emitted dependency closure is incomplete.
    if (digest !== null) programs[name] = digest;
  }

  // Link the child CJS script strictly in memory from the exact same atomic
  // snapshot (zero disk reads, zero TOCTOU drift between script and digests).
  const entryKey: string = harnessOut;
  const cjsResult = await esbuild.build({
    absWorkingDir: root,
    entryPoints: [HARNESS_MEM],
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "es2022",
    write: false,
    logLevel: "silent",
    plugins: [
      {
        name: "automovie-snapshot-link",
        setup(build): void {
          build.onResolve(
            { filter: new RegExp(`^${HARNESS_MEM}$`) },
            () => ({
              path: entryKey,
              namespace: "automovie-mem",
            }),
          );
          build.onResolve({ filter: /./, namespace: "automovie-mem" }, (
            args,
          ) => {
            if (!args.path.startsWith("."))
              return { path: args.path, external: true };
            const resolved: string = path.posix.normalize(
              path.posix.join(path.posix.dirname(args.importer), args.path),
            );
            if (!textByOutput.has(resolved))
              throw new Error(
                `preparation snapshot missing emitted chunk "${resolved}"`,
              );
            return { path: resolved, namespace: "automovie-mem" };
          });
          build.onLoad({ filter: /./, namespace: "automovie-mem" }, (args) => {
            const contents: string | undefined = textByOutput.get(args.path);
            if (contents === undefined)
              throw new Error(
                `preparation snapshot missing module "${args.path}"`,
              );
            return { contents, loader: "js", resolveDir: root };
          });
        },
      },
    ],
  });

  const script: string = cjsResult.outputFiles[0]?.text ?? "";
  return `${script}\nmodule.exports.start(${JSON.stringify(programs)});\n`;
}

interface IStageReExport {
  readonly exported: string;
  readonly imported: string;
  readonly specifier: string;
}

interface IStageListing {
  readonly exports: readonly string[];
  readonly reExports: ReadonlyMap<string, IStageReExport>;
  readonly distinctReExports: boolean;
}

/**
 * Transpile the single `.stages` file unbundled to list its exported stage
 * names and detect whether it consists solely of direct re-exports from
 * distinct modules.
 */
async function readStageListing(
  esbuild: typeof Esbuild,
  root: string,
  listed: string,
): Promise<IStageListing> {
  const { outputFiles, metafile } = await esbuild.build({
    absWorkingDir: root,
    entryPoints: [listed],
    outdir: root,
    format: "esm",
    write: false,
    metafile: true,
    logLevel: "silent",
  });
  const exports: string[] = Object.values(metafile.outputs).flatMap(
    ({ exports: names }): string[] => names,
  );
  const rawText: string = outputFiles[0]?.text ?? "";
  const text: string = rawText.replace(
    /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/gu,
    (token: string): string =>
      token.startsWith('"') || token.startsWith("'") ? token : "",
  );
  const reExports: Map<string, IStageReExport> = new Map();

  const namedReExport: RegExp =
    /\bexport\s*\{([^}]*)\}\s*from\s*(?:"([^"]+)"|'([^']+)')\s*;?/gu;
  let remainder: string = text.replace(
    namedReExport,
    (_full: string, body: string, dq?: string, sq?: string): string => {
      const specifier: string = dq ?? sq ?? "";
      for (const rawClause of body.split(",")) {
        const clause: string = rawClause.trim();
        if (clause.length === 0) continue;
        const parts: string[] = clause.split(/\s+as\s+/u);
        const imported: string = (parts[0] ?? "").trim();
        const exported: string = (parts[1] ?? imported).trim();
        if (IDENTIFIER.test(imported) && IDENTIFIER.test(exported))
          reExports.set(exported, { exported, imported, specifier });
      }
      return "";
    },
  );

  const namespaceReExport: RegExp =
    /\bexport\s*\*\s*as\s+([A-Za-z_$][\w$]*)\s+from\s*(?:"([^"]+)"|'([^']+)')\s*;?/gu;
  remainder = remainder.replace(
    namespaceReExport,
    (_full: string, exported: string, dq?: string, sq?: string): string => {
      const specifier: string = dq ?? sq ?? "";
      reExports.set(exported, { exported, imported: "*", specifier });
      return "";
    },
  );

  const listedDir: string = path.dirname(listed);
  const targets: Set<string> = new Set();
  let distinctReExports: boolean =
    remainder.trim().length === 0 &&
    exports.length > 0 &&
    reExports.size === exports.length;
  if (distinctReExports) {
    for (const name of exports) {
      const entry: IStageReExport | undefined = reExports.get(name);
      if (entry === undefined) {
        distinctReExports = false;
        break;
      }
      const key: string = normalizeSpecifierTarget(listedDir, entry.specifier);
      if (targets.has(key)) {
        distinctReExports = false;
        break;
      }
      targets.add(key);
    }
  }

  return { exports, reExports, distinctReExports };
}

function normalizeSpecifierTarget(fromDir: string, specifier: string): string {
  if (!specifier.startsWith(".")) return `pkg:${specifier}`;
  const resolved: string = path
    .resolve(fromDir, specifier)
    .replace(/\.[cm]?[jt]sx?$/u, "");
  return process.platform === "win32" ? resolved.toLowerCase() : resolved;
}

/**
 * Hash a stage entry and its transitively imported ESM split chunks canonically.
 * Returns `null` (fail-closed) if any non-external output dependency is missing
 * from the snapshot.
 */
function digestSplitOutput(
  entryOut: string,
  outputs: Readonly<Record<string, Esbuild.Metafile["outputs"][string]>>,
  textByOutput: ReadonlyMap<string, string>,
): string | null {
  if (!textByOutput.has(entryOut) || !(entryOut in outputs)) return null;
  const visited: Set<string> = new Set([entryOut]);
  const order: string[] = [entryOut];
  const chunkSlot: Map<string, number> = new Map();
  const externals: string[] = [];
  for (let head: number = 0; head < order.length; ++head) {
    const current: string = order[head]!;
    const record = outputs[current];
    if (record === undefined) return null;
    for (const imp of record.imports) {
      if (imp.external) {
        externals.push(imp.path);
        continue;
      }
      if (!(imp.path in outputs) || !textByOutput.has(imp.path)) return null;
      if (!visited.has(imp.path)) {
        visited.add(imp.path);
        chunkSlot.set(imp.path, chunkSlot.size);
        order.push(imp.path);
      }
    }
  }
  const hash = createHash("sha256");
  for (const ext of externals) hash.update(`ext:${ext}\0`);
  for (const outKey of order) {
    let text: string | undefined = textByOutput.get(outKey);
    if (text === undefined) return null;
    const outDir: string = path.posix.dirname(outKey);
    // Normalize relative chunk specifiers by deterministic traversal slot so
    // unrelated chunk filename hash changes never perturb this stage's digest.
    for (const [chunkKey, slot] of chunkSlot) {
      let rel: string = path.posix.relative(outDir, chunkKey);
      if (!rel.startsWith(".")) rel = `./${rel}`;
      text = text.split(rel).join(`./__automovie_chunk_${slot}__.js`);
    }
    hash.update(text);
    hash.update("\0");
  }
  return hash.digest("hex");
}

/**
 * Import the preparation by its name so esbuild reports a missing export.
 */
function harnessSource(entry: string, sentinel: string): string {
  return [
    `import { prepareArchive } from ${specify(entry)};`,
    `import * as entry from ${specify(entry)};`,
    `import { runPageArchiveChild } from ${specify(path.join(__dirname, "runPageArchiveChild"))};`,
    ``,
    `export function start(programs: Record<string, string>): void {`,
    `  runPageArchiveChild(prepareArchive, "${sentinel}", { divided: entry.divided, programs }).catch(`,
    `    (error: unknown): void => {`,
    `      console.error(`,
    `        error instanceof Error ? error.stack ?? error.message : String(error),`,
    `      );`,
    `      process.exitCode = 1;`,
    `    },`,
    `  );`,
    `}`,
    ``,
  ].join("\n");
}

function specify(file: string): string {
  return JSON.stringify(file.split(path.sep).join("/"));
}

/** Virtual entry and output names for the single-snapshot stage build. */
const HARNESS_ENTRY: string = "automovie-harness-entry";
const HARNESS_OUTPUT: string = "prepare-archive";
const HARNESS_MEM: string = "automovie-harness-mem";
const STAGE: string = "automovie-stage:";
const STAGE_OUTPUT: string = "stage-";
const IDENTIFIER: RegExp = /^[A-Za-z_$][\w$]*$/u;
