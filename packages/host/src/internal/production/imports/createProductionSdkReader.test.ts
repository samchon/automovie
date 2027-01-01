import assert from "node:assert/strict";
import childProcess from "node:child_process";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, test, vi } from "vitest";

import { hashPresentFile } from "../../file/hashPresentFile";
import { createMotionTakeDigests } from "../../motionTake/createMotionTakeDigests";
import { identifyMotionTakePackages } from "../../motionTake/identifyMotionTakePackages";
import { readProductionSdkIdentity } from "./readProductionSdkIdentity";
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
  test.each([8, 16])("Share SDK identity work across compatible loads while detecting edits (%i packages)", async (count) => {
    const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "automovie-sdk-mixed-")));
    const links: string[] = [];
    try {
      const modules = path.join(root, "node_modules", "@automovie");
      fs.mkdirSync(modules, { recursive: true });
      const imports = Array.from({ length: count }, (_, i) => ({
        name: `@automovie/part-${i}`, issuer: "src/shot.ts",
      }));
      fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({
        dependencies: Object.fromEntries(imports.map(({ name }) => [name, "1.0.0"])),
      }));
      const files = imports.map(({ name }, i) => {
        const link = path.join(root, "node_modules", name);
        const folder = i === 0 ? link : path.join(root, `part-${i}`);
        fs.mkdirSync(folder);
        if (i === 1) fs.mkdirSync(path.join(folder, ".git"));
        if (i !== 0) {
          fs.symlinkSync(folder, link, "junction");
          links.push(link);
        }
        fs.writeFileSync(path.join(folder, "package.json"), JSON.stringify({
          name, version: "1.0.0", main: "main.js",
        }));
        const file = path.join(folder, "main.js");
        fs.writeFileSync(file, "export default 1;");
        return file;
      });
      Object.assign(git, { "rev-parse": "1".repeat(40), "ls-tree": "", diff: "", "ls-files": "" });
      const reads: string[] = [];
      const fresh = await readProductionSdkIdentity(root, "production", async (file) => {
        reads.push(file);
        return hashPresentFile(file);
      });
      const compare = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;
      assert.deepEqual(
        reads.filter((file) => file.endsWith("main.js")).sort(compare),
        [...files].sort(compare),
      );
      asked.length = 0;
      const reader = createProductionSdkReader(root, "production");
      const together = await Promise.all(imports.map(() => reader()));
      assert.deepEqual(together, Array<string>(count).fill(fresh));
      assert.equal(asked.filter((command) => command === "rev-parse").length, 1);
      const opened = vi.spyOn(fs, "createReadStream");
      syncBuiltinESMExports();
      const shared = createMotionTakeDigests();
      const direct = await identifyMotionTakePackages(root, imports, shared);
      const second = imports.slice(count / 2);
      const branch = await identifyMotionTakePackages(root, second, shared);
      for (const [key, value] of branch) assert.equal(value, direct.get(key));
      const entries = (): number => opened.mock.calls.filter(([file]) =>
        String(file).endsWith("main.js"),
      ).length;
      assert.equal(entries(), count);
      await identifyMotionTakePackages(root, second, createMotionTakeDigests());
      assert.equal(entries(), count + second.length);
      opened.mockRestore();
      syncBuiltinESMExports();
      const changed = files[count - 1]!;
      const time = fs.statSync(changed).mtime;
      fs.writeFileSync(changed, "export default 2;");
      fs.utimesSync(changed, time, time);
      const next = await reader();
      assert.notEqual(next, fresh);
      assert.equal(next, await readProductionSdkIdentity(root));
      const edited = await identifyMotionTakePackages(root, imports, createMotionTakeDigests());
      assert.deepEqual([...edited.keys()], [...direct.keys()]);
      assert.deepEqual([...direct.keys()].filter((key) => direct.get(key) !== edited.get(key)),
        [`npm:${imports[count - 1]!.name}`]);
      fs.writeFileSync(changed, "export default 1;");
      assert.equal(await reader(), fresh);
    } finally {
      for (const link of links) fs.unlinkSync(link);
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test("a linked SDK resolves a slash-delimited manifest entry to one native file", async () => {
    const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "automovie-sdk-entry-")));
    const name = "@automovie/nested";
    const link = path.join(root, "node_modules", name);
    const sdk = path.join(root, "linked SDK");
    const entry = path.join(sdk, "lib", "nested", "main.js");
    try {
      fs.mkdirSync(path.dirname(link), { recursive: true });
      fs.mkdirSync(path.dirname(entry), { recursive: true });
      fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ dependencies: { [name]: "1.0.0" } }));
      fs.writeFileSync(path.join(sdk, "package.json"), JSON.stringify({
        name, version: "1.0.0", main: "./lib/nested/main.js",
      }));
      fs.symlinkSync(sdk, link, "junction");
      const reads: string[] = [];
      const identify = () => readProductionSdkIdentity(root, "production", async (file) => {
        reads.push(file);
        return hashPresentFile(file);
      });
      fs.writeFileSync(entry, "export default 1;");
      const original = await identify();
      fs.writeFileSync(entry, "export default 2;");
      assert.notEqual(await identify(), original);
      fs.writeFileSync(entry, "export default 1;");
      assert.equal(await identify(), original);
      assert.deepEqual(reads.filter((file) => file.endsWith("main.js")), [entry, entry, entry]);
    } finally {
      if (fs.existsSync(link)) fs.unlinkSync(link);
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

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
