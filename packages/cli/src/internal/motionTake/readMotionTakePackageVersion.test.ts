import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { readMotionTakePackageVersion } from "./readMotionTakePackageVersion";

describe("readMotionTakePackageVersion", () => {
  test("reads the nearest installed copy above the issuing file, as Node resolves it", async () => {
    await withRoot(async (root: string): Promise<void> => {
      await install(root, "@automovie/motions", { name: "@automovie/motions", version: "0.5.0" });
      await install(path.join(root, "src"), "@automovie/motions", { name: "@automovie/motions", version: "0.5.1" });
      assert.equal(await readMotionTakePackageVersion(root, "@automovie/motions", "src/films/rain.ts"), "0.5.1");
      assert.equal(await readMotionTakePackageVersion(root, "@automovie/motions", "film.ts"), "0.5.0");
    });
  });

  test("refuses an installed manifest of another package or without a version", async () => {
    await withRoot(async (root: string): Promise<void> => {
      await install(root, "a", { name: "b", version: "1.0.0" });
      await install(root, "c", { name: "c" });
      for (const name of ["a", "c"])
        await assert.rejects(
          readMotionTakePackageVersion(root, name, "film.ts"),
          new RegExp(`Installed package identity is unavailable: ${name}$`, "u"),
        );
    });
  });

  test("refuses a package installed nowhere above the issuer", async () => {
    await withRoot(async (root: string): Promise<void> => {
      await assert.rejects(
        readMotionTakePackageVersion(root, "automovie-absent-" + process.pid, "film.ts"),
        /Installed package version is unavailable/u,
      );
    });
  });
});

async function install(folder: string, name: string, manifest: object): Promise<void> {
  const directory: string = path.join(folder, "node_modules", ...name.split("/"));
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, "package.json"), JSON.stringify(manifest));
}

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-take-version-"));
  try {
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
