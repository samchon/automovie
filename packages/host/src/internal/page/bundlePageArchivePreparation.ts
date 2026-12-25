import type * as Esbuild from "esbuild";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import * as path from "node:path";

/**
 * Bundle a preparation entry, which exports `prepareArchive`, into the script of
 * its child process.
 *
 * A module beside the entry, `<entry>.stages.ts`, may export stages of the
 * preparation. Each stage's digest is computed from its transitively reachable
 * module graph in the single bundled `esbuild` metafile (with an ESM
 * code-splitting pass only for stages not already present as distinct modules
 * in the entry's graph), avoiding `N` redundant full CJS workspace bundles
 * while keeping exact content-based invalidation.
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
  const hasStagesFile: boolean = listed !== entry && existsSync(listed);
  const stageMeta: IStageListing | null = hasStagesFile
    ? await readStageListing(esbuild, root, listed)
    : null;
  const stages: readonly string[] = stageMeta?.exports ?? [];

  const { outputFiles, metafile } = await esbuild.build({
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
  });
  const script: string = outputFiles[0]?.text ?? "";
  const programs: Record<string, string> = {};

  if (stages.length > 0 && stageMeta !== null) {
    const inputs: Record<string, Esbuild.Metafile["inputs"][string]> =
      metafile.inputs;
    const absToKey: Map<string, string> = new Map();
    for (const key of Object.keys(inputs)) {
      if (isVirtualInput(key)) continue;
      absToKey.set(normalizeFsKey(path.resolve(root, key)), key);
    }

    const listedDir: string = path.dirname(listed);
    const candidateKeys: Map<string, { readonly key: string; readonly imported: string }> =
      new Map();
    const keyUsageCount: Map<string, number> = new Map();

    for (const name of stages) {
      const reExport: IStageReExport | undefined = stageMeta.reExports.get(name);
      if (reExport === undefined || !reExport.specifier.startsWith(".")) continue;
      const resolvedKey: string | undefined = resolveSpecifierKey(
        listedDir,
        reExport.specifier,
        absToKey,
      );
      if (resolvedKey === undefined) continue;
      candidateKeys.set(name, { key: resolvedKey, imported: reExport.imported });
      keyUsageCount.set(resolvedKey, (keyUsageCount.get(resolvedKey) ?? 0) + 1);
    }

    const graphStages: { readonly name: string; readonly key: string; readonly imported: string }[] = [];
    const fallbackStages: string[] = [];
    for (const name of stages) {
      const match = candidateKeys.get(name);
      if (match !== undefined && keyUsageCount.get(match.key) === 1)
        graphStages.push({ name, key: match.key, imported: match.imported });
      else fallbackStages.push(name);
    }

    if (graphStages.length > 0) {
      const fileCache: Map<string, Buffer | null> = new Map();
      for (const { name, key, imported } of graphStages) {
        programs[name] = digestReachableGraph(
          root,
          name,
          imported,
          key,
          inputs,
          fileCache,
        );
      }
    }

    if (fallbackStages.length > 0) {
      const splitResult = await esbuild.build({
        absWorkingDir: root,
        entryPoints: fallbackStages.map(
          (name: string): { in: string; out: string } => ({
            in: STAGE + name,
            out: STAGE_OUTPUT + name,
          }),
        ),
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
      for (const outKey of Object.keys(outputs)) {
        const base: string = path.basename(outKey, ".js");
        if (base.startsWith(STAGE_OUTPUT))
          outputByStage.set(base.slice(STAGE_OUTPUT.length), outKey);
      }
      for (const name of fallbackStages) {
        const entryOut: string | undefined = outputByStage.get(name);
        if (entryOut === undefined) continue;
        programs[name] = digestSplitOutput(entryOut, outputs, textByOutput);
      }
    }
  }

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
}

/**
 * Transpile the single `.stages` file unbundled to list its exported stage
 * names and direct module re-exports.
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
  const text: string = outputFiles[0]?.text ?? "";
  const reExports: Map<string, IStageReExport> = new Map();

  const namedReExport: RegExp =
    /\bexport\s*\{([^}]*)\}\s*from\s*(?:"([^"]+)"|'([^']+)')/gu;
  for (const match of text.matchAll(namedReExport)) {
    const body: string = match[1] ?? "";
    const specifier: string = match[2] ?? match[3] ?? "";
    for (const rawClause of body.split(",")) {
      const clause: string = rawClause.trim();
      if (clause.length === 0) continue;
      const parts: string[] = clause.split(/\s+as\s+/u);
      const imported: string = parts[0]!.trim();
      const exported: string = (parts[1] ?? imported).trim();
      if (imported.length > 0 && exported.length > 0)
        reExports.set(exported, { exported, imported, specifier });
    }
  }

  const namespaceReExport: RegExp =
    /\bexport\s*\*\s*as\s+([A-Za-z_$][\w$]*)\s+from\s*(?:"([^"]+)"|'([^']+)')/gu;
  for (const match of text.matchAll(namespaceReExport)) {
    const exported: string = match[1]!;
    const specifier: string = match[2] ?? match[3] ?? "";
    reExports.set(exported, { exported, imported: "*", specifier });
  }

  return { exports, reExports };
}

/** Resolve a relative specifier from the `.stages` directory against `metafile.inputs`. */
function resolveSpecifierKey(
  fromDir: string,
  specifier: string,
  absToKey: ReadonlyMap<string, string>,
): string | undefined {
  const baseAbs: string = path.resolve(fromDir, specifier);
  for (const suffix of RESOLVE_SUFFIXES) {
    const found: string | undefined = absToKey.get(
      normalizeFsKey(baseAbs + suffix),
    );
    if (found !== undefined) return found;
  }
  return undefined;
}

/** Hash all modules transitively reachable from `startKey` in `metafile.inputs`. */
function digestReachableGraph(
  root: string,
  stageName: string,
  imported: string,
  startKey: string,
  inputs: Readonly<Record<string, Esbuild.Metafile["inputs"][string]>>,
  fileCache: Map<string, Buffer | null>,
): string {
  const visited: Set<string> = new Set([startKey]);
  const externals: Set<string> = new Set();
  const queue: string[] = [startKey];
  for (let head: number = 0; head < queue.length; ++head) {
    const current: string = queue[head]!;
    const record = inputs[current];
    if (record === undefined) continue;
    for (const imp of record.imports) {
      if (imp.external) {
        externals.add(imp.path);
        continue;
      }
      if (!visited.has(imp.path) && imp.path in inputs) {
        visited.add(imp.path);
        queue.push(imp.path);
      }
    }
  }
  const hash = createHash("sha256");
  hash.update(`stage:${stageName}\0export:${imported}\0`);
  for (const ext of [...externals].sort()) hash.update(`ext:${ext}\0`);
  for (const key of [...visited].sort()) {
    hash.update(`mod:${key}\0`);
    let bytes: Buffer | null | undefined = fileCache.get(key);
    if (bytes === undefined) {
      if (isVirtualInput(key)) {
        bytes = null;
      } else {
        const abs: string = path.resolve(root, key);
        bytes = existsSync(abs) ? readFileSync(abs) : null;
      }
      fileCache.set(key, bytes);
    }
    if (bytes !== null) hash.update(bytes);
    else hash.update(String(inputs[key]?.bytes ?? 0));
    hash.update("\0");
  }
  return hash.digest("hex");
}

/** Hash a stage entry and its transitively imported ESM split chunks canonically. */
function digestSplitOutput(
  entryOut: string,
  outputs: Readonly<Record<string, Esbuild.Metafile["outputs"][string]>>,
  textByOutput: ReadonlyMap<string, string>,
): string {
  const visited: Set<string> = new Set([entryOut]);
  const order: string[] = [entryOut];
  const chunkSlot: Map<string, number> = new Map();
  for (let head: number = 0; head < order.length; ++head) {
    const current: string = order[head]!;
    const record = outputs[current];
    if (record === undefined) continue;
    for (const imp of record.imports) {
      if (imp.external || !(imp.path in outputs)) continue;
      if (!visited.has(imp.path)) {
        visited.add(imp.path);
        chunkSlot.set(imp.path, chunkSlot.size);
        order.push(imp.path);
      }
    }
  }
  const hash = createHash("sha256");
  for (const outKey of order) {
    let text: string = textByOutput.get(outKey) ?? "";
    const outDir: string = path.posix.dirname(outKey);
    // Normalize relative chunk specifiers by deterministic traversal slot so
    // unrelated chunk filename hash changes never perturb this stage's digest.
    for (const [chunkKey, slot] of chunkSlot) {
      let rel: string = path.posix.relative(outDir, chunkKey);
      if (!rel.startsWith(".")) rel = `./${rel}`;
      text = text.split(rel).join(`./chunk-${slot}.js`);
    }
    hash.update(text);
    hash.update("\0");
  }
  return hash.digest("hex");
}

function isVirtualInput(key: string): boolean {
  const colon: number = key.indexOf(":");
  const slash: number = key.indexOf("/");
  return colon > 1 && (slash === -1 || colon < slash);
}

function normalizeFsKey(filePath: string): string {
  const normalized: string = path.normalize(filePath);
  return process.platform === "win32" ? normalized.toLowerCase() : normalized;
}

const RESOLVE_SUFFIXES: readonly string[] = [
  "",
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".mjs",
  ".cjs",
  `${path.sep}index.ts`,
  `${path.sep}index.tsx`,
  `${path.sep}index.mts`,
  `${path.sep}index.js`,
  `${path.sep}index.mjs`,
];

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

/** The name of a stage's own bundle, as an import and as an output. */
const STAGE: string = "automovie-stage:";
const STAGE_OUTPUT: string = "stage-";
