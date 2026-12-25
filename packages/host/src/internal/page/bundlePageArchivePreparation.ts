import type * as Esbuild from "esbuild";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import * as path from "node:path";

/**
 * Bundle a preparation entry, which exports `prepareArchive`, into the script of
 * its child process.
 *
 * A module beside the entry, `<entry>.stages.ts`, may export stages of the
 * preparation. When present, the preparation entry and every stage are bundled
 * together in one atomic `esbuild.build({ splitting: true, format: "esm", metafile: true })`
 * snapshot so shared workspace modules are parsed, resolved (including tsconfig
 * path aliases) and emitted once. Each stage's digest hashes its exact emitted
 * entry and transitively imported chunks (failing closed by omitting a stage
 * from `programs` if any non-external dependency cannot be verified in the
 * snapshot), and the child CJS script is linked strictly in memory from the
 * same snapshot so the executed code and stage digests can never drift.
 *
 * @param sentinel The prefix of the line that reports the archive.
 */
export async function bundlePageArchivePreparation(
  esbuild: typeof Esbuild,
  root: string,
  entry: string,
  sentinel: string,
): Promise<string> {
  const listed: string = entry.replace(/(?=\.[cm]?[jt]sx?$)/u, ".stages");
  const stages: string[] = listed !== entry && existsSync(listed)
    ? await readExports(esbuild, root, listed)
    : [];

  if (stages.length === 0) {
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
      logLevel: "silent",
    });
    const script: string = outputFiles[0]?.text ?? "";
    return `${script}\nmodule.exports.start({});\n`;
  }

  // Single atomic esbuild snapshot covering both the preparation entry and all
  // stages, sharing workspace chunks across every entry point.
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
            ({ path: name }) => ({
              contents: `export { ${name.slice(STAGE.length)} } from ${specify(listed)};`,
              resolveDir: root,
            }),
          );
        },
      },
    ],
  });

  const textByOutput: Map<string, string> = new Map();
  for (const file of splitResult.outputFiles) {
    const rel: string = path.relative(root, file.path).split(path.sep).join("/");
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
          build.onResolve({ filter: /./, namespace: "automovie-mem" }, (args) => {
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

async function readExports(
  esbuild: typeof Esbuild,
  root: string,
  listed: string,
): Promise<string[]> {
  const { metafile } = await esbuild.build({
    absWorkingDir: root,
    entryPoints: [listed],
    outdir: root,
    format: "esm",
    write: false,
    metafile: true,
    logLevel: "silent",
  });
  return Object.values(metafile.outputs).flatMap(
    ({ exports }): string[] => exports,
  );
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
