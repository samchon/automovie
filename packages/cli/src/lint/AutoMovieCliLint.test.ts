import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import type createTtscPluginType from "@ttsc/lint";
import { describe, test } from "vitest";

import { AutoMovieCliScaffold } from "../scaffold";
import { AutoMovieCliLint } from "./AutoMovieCliLint";

const LINT_ENTRY: string = require.resolve("@ttsc/lint");
const LINT_DIR: string = path.dirname(LINT_ENTRY);
const createTtscPlugin: typeof createTtscPluginType = (
  require("@ttsc/lint") as { default: typeof createTtscPluginType }
).default;

describe("AutoMovieCliLint.PRESET", () => {
  test("exports production-only lint and format rules with no repository-internal restrictions", () => {
    const rules = AutoMovieCliLint.PRESET.rules;
    assert.ok(rules !== undefined);
    for (const name of [
      "eqeqeq",
      "no-debugger",
      "no-duplicate-imports",
      "no-fallthrough",
      "no-self-compare",
      "no-var",
      "prefer-const",
      "typescript/await-thenable",
      "typescript/ban-ts-comment",
      "typescript/no-explicit-any",
      "typescript/no-floating-promises",
      "typescript/no-misused-promises",
      "typescript/no-unnecessary-type-constraint",
      "typescript/prefer-as-const",
      "typescript/require-array-sort-compare",
      "typescript/switch-exhaustiveness-check",
    ] as const)
      assert.equal(rules[name], "error", name);

    const restricted = rules["no-restricted-syntax"];
    assert.ok(Array.isArray(restricted));
    assert.equal(restricted[0], "error");
    assert.deepEqual(restricted[1], {
      selector: "MemberExpression[object.name='Math'][property.name='random']",
      message: "Draw variation from the installed seeded generator.",
    });

    // No repository-internal boundary or import restriction rules leak into productions.
    assert.equal("boundaries/element-types" in rules, false);
    assert.equal("no-restricted-imports" in rules, false);
    assert.equal(AutoMovieCliLint.PRESET.format?.endOfLine, "lf");
    assert.equal(AutoMovieCliLint.PRESET.format?.jsDoc, true);
  });

  test("is exported by both shipped production and workspace lint configs and accepted by @ttsc/lint across depths", () => {
    const root: string = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), "automovie-lint-")),
    );
    try {
      for (const kind of ["production", "workspace"] as const) {
        const files: Record<string, string> = AutoMovieCliScaffold.create({
          kind,
          name: `lint-${kind}`,
          title: `lint ${kind}`,
        });
        assert.ok(
          files["lint.config.ts"]?.includes("AutoMovieCliLint.PRESET"),
          `${kind} lint.config.ts exports PRESET`,
        );
        const manifest: { scripts: Record<string, string> } = JSON.parse(
          files["package.json"]!,
        );
        assert.ok(manifest.scripts.lint?.includes("ttsc"), `${kind} lint script`);

        const folder: string = path.join(root, kind);
        fs.mkdirSync(folder, { recursive: true });
        fs.writeFileSync(
          path.join(folder, "tsconfig.json"),
          files["tsconfig.json"]!,
          "utf8",
        );
        fs.writeFileSync(
          path.join(folder, "lint.config.json"),
          `${JSON.stringify(AutoMovieCliLint.PRESET, null, 2)}\n`,
          "utf8",
        );

        const descriptor = createTtscPlugin({
          binary: process.execPath,
          cwd: folder,
          dirname: LINT_DIR,
          filename: LINT_ENTRY,
          plugin: { transform: "@ttsc/lint" },
          projectRoot: folder,
          tsconfig: path.join(folder, "tsconfig.json"),
        });
        assert.equal(descriptor.stage, "check");
        assert.ok(descriptor.hostInputs?.some((file: string): boolean => file.endsWith("lint.config.json")));

        if (kind === "workspace") {
          // A nested workspace member inherits the workspace root's lint config.
          const memberDir: string = path.join(folder, "ads", "spring", "demo");
          fs.mkdirSync(memberDir, { recursive: true });
          const memberTsconfig: string = path.join(memberDir, "tsconfig.json");
          fs.writeFileSync(
            memberTsconfig,
            JSON.stringify({ extends: "../../../tsconfig.json" }),
            "utf8",
          );
          const nested = createTtscPlugin({
            binary: process.execPath,
            cwd: memberDir,
            dirname: LINT_DIR,
            filename: LINT_ENTRY,
            plugin: { transform: "@ttsc/lint" },
            projectRoot: memberDir,
            tsconfig: memberTsconfig,
          });
          assert.equal(nested.stage, "check");
          assert.ok(
            nested.hostInputs?.some((file: string): boolean =>
              file === path.join(folder, "lint.config.json"),
            ),
          );
        }
      }

      // Failure path: @ttsc/lint rejects unsupported inline plugin options.
      const prodDir: string = path.join(root, "production");
      assert.throws(() =>
        createTtscPlugin({
          binary: process.execPath,
          cwd: prodDir,
          dirname: LINT_DIR,
          filename: LINT_ENTRY,
          plugin: {
            transform: "@ttsc/lint",
            rules: { "no-var": "error" },
          } as Parameters<typeof createTtscPlugin>[0]["plugin"],
          projectRoot: prodDir,
          tsconfig: path.join(prodDir, "tsconfig.json"),
        }),
      );
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
