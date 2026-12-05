import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { AutoMovieCliProduction } from "./AutoMovieCliProduction";

describe("AutoMovieCliProduction.loadModule", () => {
  test("loads a dependency installed in the production", async () => {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-production-module-"),
    );
    try {
      await fs.writeFile(path.join(root, "package.json"), "{}\n");
      const module: string = path.join(root, "node_modules", "peer-fixture");
      await fs.mkdir(module, { recursive: true });
      await fs.writeFile(
        path.join(module, "index.js"),
        'module.exports = { name: "peer" };\n',
      );
      assert.deepEqual(
        AutoMovieCliProduction.loadModule<{ name: string }>(root, "peer-fixture"),
        { name: "peer" },
      );
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });
});
