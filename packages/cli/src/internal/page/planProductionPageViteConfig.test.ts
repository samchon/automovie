import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "vitest";

import { planProductionPageViteConfig } from "./planProductionPageViteConfig";

function withThreeWorkspace(
  run: (paths: { production: string; writtenPage: string }) => void | Promise<void>,
): Promise<void> {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-vite-config-"));
  fs.mkdirSync(path.join(workspace, "node_modules", "three"), { recursive: true });
  fs.writeFileSync(
    path.join(workspace, "node_modules", "three", "package.json"),
    '{"name":"three","version":"0.0.0"}\n',
    "utf8",
  );
  const production = path.join(workspace, "production");
  const writtenPage = path.join(
    production,
    "node_modules",
    ".cache",
    "automovie (inspection)",
  );
  return Promise.resolve()
    .then(() => run({ production, writtenPage }))
    .finally(() => {
      fs.rmSync(workspace, { recursive: true, force: true });
    });
}

void test("retains the production locations and scans the literal written entry", async (): Promise<void> => {
  await withThreeWorkspace(({ production, writtenPage }) => {
    const configFile = path.join(production, "viewer.vite.config.ts");
    const publicDir = path.join(production, "media");
    const config = planProductionPageViteConfig({
      folder: writtenPage,
      configFile,
      publicDir,
    });
    assert.deepEqual(config, {
      root: writtenPage,
      configFile,
      publicDir,
      logLevel: "warn",
      clearScreen: false,
      resolve: { dedupe: ["three"] },
      optimizeDeps: { entries: ["index.html"] },
    });
    assert.equal(
      path.resolve(config.root, config.optimizeDeps.entries[0]!),
      path.join(writtenPage, "index.html"),
    );
  });
});

void test("adds Three to the actual resolver without reviving disabled inputs", async (): Promise<void> => {
  await withThreeWorkspace(async ({ writtenPage }) => {
    const config = planProductionPageViteConfig({
      folder: writtenPage,
      configFile: false,
      publicDir: false,
    });
    const vite: unknown = await import("vite");
    assert.ok(
      vite !== null &&
        typeof vite === "object" &&
        "mergeConfig" in vite &&
        typeof vite.mergeConfig === "function",
    );
    const productionOptions = {
      resolve: { dedupe: ["react"], conditions: ["production-custom"] },
    };
    const merged: unknown = Reflect.apply(vite.mergeConfig, vite, [
      productionOptions,
      config,
    ]);
    assert.deepEqual(merged, {
      resolve: { dedupe: ["react", "three"], conditions: ["production-custom"] },
      root: writtenPage,
      configFile: false,
      publicDir: false,
      logLevel: "warn",
      clearScreen: false,
      optimizeDeps: { entries: ["index.html"] },
    });
  });
});
