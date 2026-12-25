import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { createProductionSdkReader } from "./createProductionSdkReader";

function git(cwd: string, args: readonly string[]): void {
  execFileSync("git", ["-C", cwd, ...args], {
    stdio: "pipe",
    windowsHide: true,
  });
}

describe("createProductionSdkReader", (): void => {
  test("observes working-tree edits immediately, invalidates on HEAD change, and recovers from errors", async (): Promise<void> => {
    const temp: string = fs.mkdtempSync(
      path.join(os.tmpdir(), "automovie-sdk-reader-"),
    );
    try {
      const sdkDir: string = path.join(temp, "sdk-pkg");
      const prodDir: string = path.join(temp, "prod");
      fs.mkdirSync(path.join(sdkDir, "lib"), { recursive: true });
      fs.mkdirSync(prodDir, { recursive: true });
      fs.writeFileSync(
        path.join(sdkDir, "package.json"),
        JSON.stringify({
          name: "@automovie/test-sdk",
          version: "1.0.0",
          main: "lib/index.js",
        }),
      );
      fs.writeFileSync(
        path.join(sdkDir, "lib", "index.js"),
        "exports.value = 1;\n",
      );
      git(sdkDir, ["init"]);
      git(sdkDir, ["config", "user.email", "test@example.com"]);
      git(sdkDir, ["config", "user.name", "Test"]);
      git(sdkDir, ["add", "."]);
      git(sdkDir, ["commit", "-m", "initial"]);

      const prodPkg: string = path.join(prodDir, "package.json");
      fs.writeFileSync(
        prodPkg,
        JSON.stringify({
          name: "prod",
          private: true,
          dependencies: { "@automovie/test-sdk": "file:../sdk-pkg" },
        }),
      );
      fs.mkdirSync(path.join(prodDir, "node_modules", "@automovie"), {
        recursive: true,
      });
      fs.symlinkSync(
        sdkDir,
        path.join(prodDir, "node_modules", "@automovie", "test-sdk"),
        "junction",
      );

      const reader: () => Promise<string> = createProductionSdkReader(
        prodDir,
        "production",
      );
      const first: string = await reader();
      assert.equal(await reader(), first);

      // Post-edit working-tree change is observed immediately on next call.
      fs.writeFileSync(
        path.join(sdkDir, "lib", "index.js"),
        "exports.value = 2;\n",
      );
      const edited: string = await reader();
      assert.notEqual(edited, first);

      // Committing a new HEAD invalidates the immutable ls-tree cache entry.
      git(sdkDir, ["add", "lib/index.js"]);
      git(sdkDir, ["commit", "-m", "second"]);
      const committed: string = await reader();
      assert.equal(await reader(), committed);

      // A further commit with a new tracked runtime file changes identity again.
      fs.writeFileSync(
        path.join(sdkDir, "lib", "extra.js"),
        "exports.extra = true;\n",
      );
      git(sdkDir, ["add", "lib/extra.js"]);
      git(sdkDir, ["commit", "-m", "add extra"]);
      const withExtra: string = await reader();
      assert.notEqual(withExtra, committed);

      // Transient error recovery: corrupting package.json rejects, restoring succeeds.
      const savedManifest: string = fs.readFileSync(prodPkg, "utf8");
      fs.writeFileSync(prodPkg, "{ broken json");
      await assert.rejects(reader());
      fs.writeFileSync(prodPkg, savedManifest);
      assert.equal(await reader(), withExtra);
    } finally {
      fs.rmSync(temp, { recursive: true, force: true });
    }
  });
});
