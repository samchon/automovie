import assert from "node:assert/strict";
import childProcess from "node:child_process";
import * as fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, test, vi } from "vitest";

import { createProductionSdkReader } from "./createProductionSdkReader";

/** What Git answers to each command, as its `-z` formats write it. No process starts. */
const git: Record<string, string> = {};
const asked: string[] = [];

beforeEach((): void => {
  asked.length = 0;
  vi.spyOn(childProcess, "execFile").mockImplementation(((
    program: string,
    [, , , command]: readonly string[],
    _options: object,
    done: (error: Error | null, stdout: string) => void,
  ): void => {
    assert.equal(program, "git");
    asked.push(command!);
    setImmediate(done, null, git[command!]!);
  }) as never);
  syncBuiltinESMExports();
});

afterEach((): void => {
  vi.restoreAllMocks();
  syncBuiltinESMExports();
});

describe("createProductionSdkReader", (): void => {
  test("observes working-tree edits immediately, invalidates on HEAD change, and recovers from errors", async (): Promise<void> => {
    const temp: string = fs.mkdtempSync(
      path.join(os.tmpdir(), "automovie-sdk-reader-"),
    );
    try {
      const sdkDir: string = path.join(temp, "sdk-pkg");
      const prodDir: string = path.join(temp, "prod");
      fs.mkdirSync(path.join(sdkDir, "lib"), { recursive: true });
      // The folder that marks a checkout.
      fs.mkdirSync(path.join(sdkDir, ".git"));
      fs.mkdirSync(path.join(prodDir, "node_modules", "@automovie"), { recursive: true });
      fs.writeFileSync(
        path.join(sdkDir, "package.json"),
        JSON.stringify({ name: "@automovie/test-sdk", version: "1.0.0", main: "lib/index.js" }),
      );
      fs.writeFileSync(path.join(sdkDir, "lib", "index.js"), "exports.value = 1;\n");
      const prodPkg: string = path.join(prodDir, "package.json");
      const manifest: string = JSON.stringify({
        name: "prod",
        private: true,
        dependencies: { "@automovie/test-sdk": "file:../sdk-pkg" },
      });
      fs.writeFileSync(prodPkg, manifest);
      fs.symlinkSync(sdkDir, path.join(prodDir, "node_modules", "@automovie", "test-sdk"), "junction");

      Object.assign(git, {
        "rev-parse": "1".repeat(40) + "\n",
        "ls-tree": `100644 blob ${"a".repeat(40)}\tlib/index.js\0`,
        diff: "",
        "ls-files": "",
      });
      const listings = (): number => asked.filter((command: string): boolean => command === "ls-tree").length;
      const reader: () => Promise<string> = createProductionSdkReader(prodDir, "production");
      const first: string = await reader();
      assert.equal(await reader(), first);
      assert.equal(listings(), 1, "the listing of one HEAD is kept");

      // Post-edit working-tree change is observed immediately on next call.
      fs.writeFileSync(path.join(sdkDir, "lib", "index.js"), "exports.value = 2;\n");
      git["diff"] = "lib/index.js\0";
      const edited: string = await reader();
      assert.notEqual(edited, first);
      assert.equal(listings(), 1);

      // Committing a new HEAD invalidates the kept listing.
      Object.assign(git, {
        "rev-parse": "2".repeat(40) + "\n",
        "ls-tree": `100644 blob ${"b".repeat(40)}\tlib/index.js\0`,
        diff: "",
      });
      const committed: string = await reader();
      assert.equal(new Set([first, edited, committed]).size, 3);

      // Calls at once share one reading. A call while it reads waits for one that sees an edit.
      const heads = (): number => asked.filter((command: string): boolean => command === "rev-parse").length;
      const before: number = heads();
      const together: Promise<string>[] = [reader(), reader(), reader()];
      while (heads() === before) await new Promise(setImmediate);
      fs.writeFileSync(path.join(sdkDir, "lib", "index.js"), "exports.value = 30;\n");
      git["diff"] = "lib/index.js\0";
      const late: string = await reader();
      assert.equal(new Set(await Promise.all(together)).size, 1);
      assert.equal(heads() - before, 2);
      assert.equal(await reader(), late);
      fs.writeFileSync(path.join(sdkDir, "lib", "index.js"), "exports.value = 2;\n");
      git["diff"] = "";
      assert.notEqual(late, committed);
      assert.equal(await reader(), committed);
      assert.equal(listings(), 2);

      // A new runtime file changes the identity before it is tracked.
      fs.writeFileSync(path.join(sdkDir, "lib", "extra.js"), "exports.extra = true;\n");
      git["ls-files"] = "lib/extra.js\0";
      const withExtra: string = await reader();
      assert.notEqual(withExtra, committed);

      // Transient error recovery: corrupting package.json rejects, restoring succeeds.
      fs.writeFileSync(prodPkg, "{ broken json");
      await assert.rejects(reader());
      fs.writeFileSync(prodPkg, manifest);
      assert.equal(await reader(), withExtra);
    } finally {
      fs.rmSync(temp, { recursive: true, force: true });
    }
  });
});
