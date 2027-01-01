import { execFileSync, spawnSync } from "node:child_process";
import * as fs from "node:fs";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";

/** The pre-migration original public model tier recorded by the baseline. */
export const ORIGINAL_REVISION = "b889fb0634907c8bdd89702b0487e532a4f14909";
/** The diagnostic two-layer base before this campaign's candidate. */
export const DIAGNOSTIC_REVISION = "0cb59d355c";

export interface IHistoricalModules {
  readonly [name: string]: unknown;
}

type Esbuild = {
  buildSync(options: Readonly<Record<string, unknown>>): { outputFiles?: readonly { readonly text: string }[] };
};

const requireFromTest = createRequire(import.meta.url);
const esbuild: Esbuild = requireFromTest(
  requireFromTest.resolve("esbuild", { paths: [requireFromTest.resolve("vite/package.json")] }),
) as Esbuild;

function repoRoot(): string {
  let current = __dirname;
  for (let i = 0; i < 12; ++i) {
    if (fs.existsSync(path.join(current, "pnpm-workspace.yaml"))) return current;
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  throw new Error("cannot locate the repository root");
}

/**
 * Bundle named modules from one pinned git revision in memory and return their exports.
 *
 * The pinned tree is read from git into an operating-system test temporary directory and
 * removed before returning; no candidate or working-tree file is consulted, and no file is
 * restored into the checkout. Bare `@automovie/*` runtime imports are unsupported because
 * the original archetype declarations are data-only and their type imports erase.
 */
export function loadPinnedExports<Name extends string>(
  revision: string,
  modules: Readonly<Record<Name, string>>,
): Readonly<Record<Name, unknown>> {
  const root = repoRoot();
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-archetypes-history-"));
  try {
    const archive = path.join(temporary, "revision.tar");
    const archived = spawnSync("git", ["archive", "--format=tar", "--output", archive, revision, "packages/archetypes/src"], {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
    });
    if (archived.status !== 0)
      throw new Error(`git archive ${revision} failed: ${archived.stderr ?? archived.error?.message ?? archived.status}`);
    const extracted = spawnSync("tar", ["-xf", "-"], {
      cwd: temporary,
      input: fs.readFileSync(archive),
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
    });
    if (extracted.status !== 0)
      throw new Error(`tar extract ${revision} failed: ${extracted.stderr ?? extracted.error?.message ?? extracted.status}`);
    const entries = Object.entries(modules) as [Name, string][];
    const lines = entries.map(([name, module], i) => {
      const target = path.join(temporary, "packages/archetypes/src", module).replaceAll("\\", "/");
      if (!fs.existsSync(target)) throw new Error(`pinned module missing at ${revision}: ${module}`);
      return `export * as m${i} from ${JSON.stringify(target)};`;
    });
    const entry = path.join(temporary, "entry.ts");
    fs.writeFileSync(entry, lines.join("\n"), "utf8");
    const built = esbuild.buildSync({
      entryPoints: [entry],
      bundle: true,
      format: "cjs",
      platform: "node",
      target: "node22",
      write: false,
      external: ["@automovie/*"],
      logLevel: "silent",
    });
    const code = built.outputFiles?.[0]?.text;
    if (code === undefined) throw new Error(`esbuild produced no bundle for ${revision}`);
    const holder: { exports: Record<string, unknown> } = { exports: {} };
    const loader = new Function("module", "exports", "require", code) as (
      module: { exports: Record<string, unknown> },
      exports: Record<string, unknown>,
      require: (specifier: string) => unknown,
    ) => void;
    loader(holder, holder.exports, (specifier) => {
      throw new Error(`pinned revision ${revision} requires unsupported runtime module ${specifier}`);
    });
    return Object.fromEntries(
      entries.map(([name], i) => [name, holder.exports[`m${i}`]]),
    ) as Record<Name, unknown>;
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}

/** Execute one command only to verify git availability without throwing from module load. */
export function hasPinnedRevision(revision: string): boolean {
  try {
    execFileSync("git", ["cat-file", "-e", `${revision}^{commit}`], { cwd: repoRoot(), stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}
