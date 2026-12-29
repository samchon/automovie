import assert from "node:assert/strict";
import childProcess from "node:child_process";
import * as fs from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import type createTtscPluginType from "@ttsc/lint";
import { afterEach, describe, test, vi } from "vitest";

import { AutoMovieCliScaffold } from "../scaffold";
import { AutoMovieCliLint } from "./AutoMovieCliLint";

const LINT_ENTRY: string = require.resolve("@ttsc/lint");
const createTtscPlugin: typeof createTtscPluginType = (
  require("@ttsc/lint") as { default: typeof createTtscPluginType }
).default;

type PluginEntry = Parameters<typeof createTtscPlugin>[0]["plugin"];

afterEach((): void => {
  vi.restoreAllMocks();
});

function withFolder<Result>(run: (root: string) => Result): Result {
  const root: string = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "automovie-lint-")),
  );
  const remove = (): void => fs.rmSync(root, { recursive: true, force: true });
  try {
    const result: Result = run(root);
    if (result instanceof Promise) return result.finally(remove) as Result;
    remove();
    return result;
  } catch (error) {
    remove();
    throw error;
  }
}

function write(file: string, text: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, "utf8");
}

/** The files that a new production or a new workspace receives. */
function shipped(kind: "production" | "workspace"): Record<string, string> {
  return AutoMovieCliScaffold.create({
    kind,
    name: `lint-${kind}`,
    title: `lint ${kind}`,
  });
}

/** Lint the project of a folder up to the evaluation of its configuration. */
function lint(folder: string, plugin: PluginEntry = { transform: "@ttsc/lint" }): void {
  createTtscPlugin({
    binary: process.execPath,
    cwd: folder,
    dirname: path.dirname(LINT_ENTRY),
    filename: LINT_ENTRY,
    plugin,
    projectRoot: folder,
    tsconfig: path.join(folder, "tsconfig.json"),
  });
}

/**
 * The configuration that the linter evaluates for the project of a folder. The process that
 * would evaluate it fails at once, and the linter then names the file.
 */
function evaluated(folder: string): string {
  vi.spyOn(childProcess, "spawnSync").mockImplementation(((
    _command: string,
    [first]: readonly string[],
  ): object =>
    first === "-e"
      ? {
          status: 0,
          signal: null,
          stdout: JSON.stringify({ bun: false, registerHooks: true, executable: process.execPath }),
        }
      : { status: 1, signal: null }) as unknown as typeof childProcess.spawnSync);
  try {
    lint(folder);
  } catch (error) {
    return /lint config (.+) evaluation failed with exit code 1/u.exec((error as Error).message)?.[1] ?? String(error);
  }
  return "no configuration";
}

describe("AutoMovieCliLint.PRESET", (): void => {
  test("carries no restriction of this repository into a production", (): void => {
    const names: string[] = Object.keys(AutoMovieCliLint.PRESET.rules ?? {});
    assert.ok(names.length > 0);
    assert.deepEqual(
      names.filter((name: string): boolean => name.startsWith("boundaries/") || name === "no-restricted-imports"),
      [],
    );
    assert.equal("plugins" in AutoMovieCliLint.PRESET, false);
  });

  const layouts = { production: shipped("production"), workspace: shipped("workspace") };
  for (const kind of ["production", "workspace"] as const)
    test(`the shipped ${kind} exports the preset of the installed package`, async (): Promise<void> => {
      await withFolder(async (root: string): Promise<void> => {
        write(
          path.join(root, "node_modules", "automovie", "package.json"),
          JSON.stringify({ name: "automovie", type: "module", main: "index.js" }),
        );
        write(
          path.join(root, "node_modules", "automovie", "index.js"),
          'export const AutoMovieCliLint = { PRESET: { rules: { "installed-rule": "error" } } };\n',
        );
        const file: string = path.join(root, "lint.config.mjs");
        write(file, stripTypeScriptTypes(layouts[kind]["lint.config.ts"]!));
        const loaded: { default: unknown } = await import(pathToFileURL(file).href);
        assert.deepEqual(loaded.default, { rules: { "installed-rule": "error" } });
      });
    });

  test("a production is linted by its own configuration", (): void => {
    withFolder((root: string): void => {
      const files = layouts.production;
      for (const name of ["tsconfig.json", "lint.config.ts"]) write(path.join(root, name), files[name]!);
      assert.equal(evaluated(root), path.join(root, "lint.config.ts"));
    });
  });

  test("a nested member uses its shipped lint configuration before the workspace fallback", (): void => {
    withFolder((root: string): void => {
      const files = layouts.workspace;
      for (const name of ["tsconfig.json", "lint.config.ts"]) write(path.join(root, name), files[name]!);
      const member: string = path.join(root, "ads", "spring", "demo");
      const installed = AutoMovieCliScaffold.create({
        kind: "workspace-production", member: "ads/spring/demo", name: "demo", title: "demo",
      });
      for (const name of ["tsconfig.json", "lint.config.ts"]) write(path.join(member, name), installed[name]!);
      assert.equal(evaluated(member), path.join(member, "lint.config.ts"));
      fs.unlinkSync(path.join(member, "lint.config.ts"));
      assert.equal(evaluated(member), path.join(root, "lint.config.ts"));
    });
  });

  test("the linter refuses rules that stand beside the plugin instead of in the configuration", (): void => {
    withFolder((root: string): void => {
      write(path.join(root, "tsconfig.json"), "{}");
      assert.throws(
        (): void => lint(root, { transform: "@ttsc/lint", rules: { "no-var": "error" } } as PluginEntry),
        /rules/u,
      );
    });
  });
});
