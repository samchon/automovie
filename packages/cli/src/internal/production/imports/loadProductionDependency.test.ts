import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { loadProductionDependency } from "./loadProductionDependency";

describe("loadProductionDependency", () => {
  test("loads the module installed in the production, refuses a missing one and wraps a load failure", async () => {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-production-dependency-"),
    );
    try {
      await fs.writeFile(path.join(root, "package.json"), "{}\n");
      assert.throws(
        () => loadProductionDependency(root, "renderer-fixture"),
        (error: unknown): boolean =>
          error instanceof Error &&
          error.message ===
            `renderer-fixture is not installed in ${root}. Add it to the production's dependencies.` &&
          error.cause instanceof Error,
      );

      const failing: string = path.join(root, "node_modules", "failing-fixture");
      await fs.mkdir(failing, { recursive: true });
      await fs.writeFile(
        path.join(failing, "index.js"),
        'throw new Error("compiler changed during loading");\n',
      );
      assert.throws(
        () => loadProductionDependency(root, "failing-fixture"),
        (error: unknown): boolean =>
          error instanceof Error &&
          error.message ===
            `Could not load failing-fixture at ${path.join(failing, "index.js")}` &&
          error.cause instanceof Error &&
          error.cause.message === "compiler changed during loading",
      );

      const working: string = path.join(root, "node_modules", "working-fixture");
      await fs.mkdir(working, { recursive: true });
      await fs.writeFile(
        path.join(working, "index.js"),
        "module.exports = { answer: 42 };\n",
      );
      assert.deepEqual(
        loadProductionDependency<{ answer: number }>(root, "working-fixture"),
        { answer: 42 },
      );
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });
});
