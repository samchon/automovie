import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";
import * as vite from "vite";

import { findProductionViteConfig } from "./findProductionViteConfig";

describe("findProductionViteConfig", () => {
  async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
    const root: string = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), "automovie-vite-config-")),
    );
    try {
      await run(root);
    } finally {
      fs.rmSync(root, { recursive: true });
    }
  }

  test("finds the file the production's Vite loads", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const file: string = path.join(root, "vite.config.mts");
      fs.writeFileSync(file, "export default {};\n");
      const found: string | false = await findProductionViteConfig(vite, root);
      assert.ok(found !== false);
      assert.equal(path.resolve(found), file);
    });
  });

  test("finds nothing in a production without a configuration", async () => {
    await withRoot(async (root: string): Promise<void> => {
      assert.equal(await findProductionViteConfig(vite, root), false);
    });
  });

  test("rejects a configuration that does not load", async () => {
    await withRoot(async (root: string): Promise<void> => {
      fs.writeFileSync(
        path.join(root, "vite.config.mjs"),
        'throw new Error("broken configuration");\n',
      );
      await assert.rejects(findProductionViteConfig(vite, root), {
        message: "broken configuration",
      });
    });
  });
});
