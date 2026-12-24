import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readCheckOptions } from "./readCheckOptions";

describe("readCheckOptions", () => {
  test("defaults to read-only status for the production entry", () => {
    const { run, module, explicitModule } = readCheckOptions([], "checks.ts");
    assert.deepEqual([run, module, explicitModule], [false, "checks.ts", false]);
  });

  test("keeps a stage gate independent of ordered and deduplicated checks", () => {
    assert.deepEqual(
      readCheckOptions([
        "--module=src/cut check.ts",
        "--subject=hero",
        "--subject=prop",
        "--subject=hero",
        "--only=clearance",
        "--only=support",
        "--only=clearance",
        "--require=delivery",
        "--run",
        "--json",
      ], "checks.ts"),
      {
        module: "src/cut check.ts",
        explicitModule: true,
        subjects: ["hero", "prop"],
        only: ["clearance", "support"],
        require: "delivery",
        run: true,
        json: true,
      },
    );
  });

  test("refuses repeated singular options and blank text values", () => {
    for (const [args, reason] of [
      [["--module=one.ts", "--module=two.ts"], /at most one/u],
      [["--require=draft", "--require=release"], /at most one/u],
      [["--subject=  "], /must not be blank/u],
      [["--only="], /must not be blank/u],
    ] as const)
      assert.throws(() => readCheckOptions(args, "checks.ts"), reason);
  });
});
