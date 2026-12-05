import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { planPageResolveOptions } from "./planPageResolveOptions";

describe("planPageResolveOptions", () => {
  test("deduplicates Three only when the production or an ancestor installs it", async () => {
    const workspace: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-resolve-options-"),
    );
    try {
      const production: string = path.join(workspace, "movies", "short");
      await fs.mkdir(production, { recursive: true });
      assert.deepEqual(planPageResolveOptions(production), { dedupe: [] });

      const three: string = path.join(workspace, "node_modules", "three");
      await fs.mkdir(three, { recursive: true });
      await fs.writeFile(path.join(three, "package.json"), "{}\n");
      assert.deepEqual(planPageResolveOptions(production), { dedupe: ["three"] });
    } finally {
      await fs.rm(workspace, { recursive: true });
    }
  });
});
