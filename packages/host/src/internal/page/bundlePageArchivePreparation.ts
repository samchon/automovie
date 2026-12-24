import type * as Esbuild from "esbuild";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import * as path from "node:path";

/**
 * Bundle a preparation entry into the script of its child process.
 *
 * A module beside the entry, `<entry>.stages.ts`, may export stages of the
 * preparation. Each is bundled alone as well, and the script gets the digest of
 * that text. The digest changes when code that the stage uses does, and stays when
 * other code changes, as far as the packages declare that their modules have no
 * side effects.
 *
 * @param prepares The function that the entry exports.
 * @param sentinel The prefix of the line that reports the archive.
 */
export async function bundlePageArchivePreparation(
  esbuild: typeof Esbuild,
  root: string,
  entry: string,
  prepares: string,
  sentinel: string,
): Promise<string> {
  const listed: string = entry.replace(/(?=\.[cm]?[jt]sx?$)/u, ".stages");
  const stages: string[] = listed !== entry && existsSync(listed)
    ? await readExports()
    : [];
  const { outputFiles } = await esbuild.build({
    absWorkingDir: root,
    stdin: {
      contents: harnessSource(entry, prepares, sentinel),
      resolveDir: root,
      loader: "ts",
      sourcefile: "prepare-archive.ts",
    },
    entryPoints: stages.map((name: string): { in: string; out: string } => ({ in: STAGE + name, out: STAGE_OUTPUT + name })),
    outdir: root,
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "es2022",
    write: false,
    logLevel: "silent",
    plugins: [
      {
        name: "automovie-stages",
        setup(build): void {
          // esbuild reads a filter as a Go expression, and Go has no flag `u`.
          build.onResolve({ filter: new RegExp(`^${STAGE}`) }, (
            { path: name },
          ) => ({ path: name, namespace: "automovie-stage" }));
          build.onLoad({ filter: /./, namespace: "automovie-stage" }, (
            { path: name },
          ) => ({
            contents: `export { ${name.slice(STAGE.length)} } from ${specify(listed)};`,
            resolveDir: root,
          }));
        },
      },
    ],
  });
  const programs: Record<string, string> = {};
  let script: string = "";
  for (const { path: file, text } of outputFiles) {
    const name: string = path.basename(file, ".js");
    if (name.startsWith(STAGE_OUTPUT))
      programs[name.slice(STAGE_OUTPUT.length)] =
        createHash("sha256").update(text).digest("hex");
    else script = text;
  }
  return `${script}\nmodule.exports.start(${JSON.stringify(programs)});\n`;

  async function readExports(): Promise<string[]> {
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
}

/**
 * Import the named preparation entry so esbuild reports a missing export.
 */
function harnessSource(
  entry: string,
  prepares: string,
  sentinel: string,
): string {
  return [
    `import { ${prepares} as prepare } from ${specify(entry)};`,
    `import * as entry from ${specify(entry)};`,
    `import { runPageArchiveChild } from ${specify(path.join(__dirname, "runPageArchiveChild"))};`,
    ``,
    `export function start(programs: Record<string, string>): void {`,
    `  runPageArchiveChild(prepare, "${sentinel}", { divided: entry.divided, programs }).catch(`,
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
