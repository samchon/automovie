import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { planPageResolveOptions } from "./planPageResolveOptions";

describe("planPageResolveOptions", () => {
  test("shares a library a package expects from its host once the production or an ancestor installs it", async () => {
    const workspace: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-resolve-options-"),
    );
    async function install(name: string, manifest: object): Promise<void> {
      const folder: string = path.join(workspace, "node_modules", name);
      await fs.mkdir(folder, { recursive: true });
      await fs.writeFile(
        path.join(folder, "package.json"),
        JSON.stringify({ name, version: "1.0.0", ...manifest }),
      );
    }
    try {
      const production: string = path.join(workspace, "movies", "short");
      await fs.mkdir(production, { recursive: true });
      await fs.writeFile(
        path.join(production, "package.json"),
        '{"dependencies":{"dragon-body":"1","sound":"1"}}',
      );
      await install("dragon-body", { peerDependencies: { three: "1" } });
      await install("sound", {});
      assert.deepEqual(planPageResolveOptions(production), { dedupe: [] });

      await install("three", {});
      assert.deepEqual(planPageResolveOptions(production), {
        dedupe: ["three"],
      });
    } finally {
      await fs.rm(workspace, { recursive: true });
    }
  });
});
