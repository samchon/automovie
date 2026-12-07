import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { readCheckOptions } from "./readCheckOptions";

describe("readCheckOptions", () => {
  test("defaults to read-only status for the production entry", () => {
    assert.deepEqual(readCheckOptions([]), {
      module: "src/executable/check.ts",
      explicitModule: false,
      subjects: [],
      only: [],
      require: null,
      run: false,
      json: false,
    });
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
      ]),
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
      assert.throws(() => readCheckOptions(args), reason);
  });
});
