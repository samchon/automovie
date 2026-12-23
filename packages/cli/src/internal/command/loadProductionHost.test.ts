import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "vitest";

import type { IProductionHost } from "./IProductionHost";
import { loadProductionHost } from "./loadProductionHost";

// This package's own `node_modules` holds a host, which the test runner puts
// on `NODE_PATH` as pnpm does for the launcher.
test("does not take a host installed outside the production", async (): Promise<void> => {
  await withProduction(async (root: string): Promise<void> => {
    assert.equal(await loadProductionHost(root), null);
  });
});

test("loads the production's own host", async (): Promise<void> => {
  await withProduction(async (root: string): Promise<void> => {
    installHost(root, HOST_MANIFEST, "exports.run = async () => 7;");
    const host: IProductionHost | null = await loadProductionHost(root);
    assert.equal(await host?.run([], root, root), 7);
  });
});

test("treats a host release without an executable as missing", async (): Promise<void> => {
  await withProduction(async (root: string): Promise<void> => {
    installHost(root, { name: "@automovie/host", exports: { ".": "./run.cjs" } }, "");
    assert.equal(await loadProductionHost(root), null);
  });
});

test("reports a failure inside an installed host", async (): Promise<void> => {
  await withProduction(async (root: string): Promise<void> => {
    installHost(root, HOST_MANIFEST, `require("absent-dependency");`);
    await assert.rejects(loadProductionHost(root), /absent-dependency/u);
  });
});

const HOST_MANIFEST: object = {
  name: "@automovie/host",
  exports: { "./executable": "./run.cjs" },
};

/** Install a host with this manifest and executable in a production. */
function installHost(root: string, manifest: object, executable: string): void {
  const directory: string = path.join(root, "node_modules", "@automovie", "host");
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, "package.json"), JSON.stringify(manifest));
  fs.writeFileSync(path.join(directory, "run.cjs"), executable);
}

/** Run with an empty production folder and remove it afterwards. */
async function withProduction(
  run: (root: string) => Promise<void>,
): Promise<void> {
  const root: string = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "automovie-host-")),
  );
  try {
    await run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
