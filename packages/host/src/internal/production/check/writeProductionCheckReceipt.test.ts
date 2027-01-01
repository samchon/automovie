import assert from "node:assert/strict";
import fsDefault, * as fs from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import { writeProductionCheckReceipt } from "./writeProductionCheckReceipt";

describe("writeProductionCheckReceipt", () => {
  test("creates the receipt folder and replaces the receipt on each run", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const file: string = path.join(root, "receipts", "film", "check.json");
      await writeProductionCheckReceipt(file, "first", false);
      await writeProductionCheckReceipt(file, "second", false);
      assert.equal(await fs.readFile(file, "utf8"), "second");
      assert.deepEqual(await fs.readdir(path.dirname(file)), ["check.json"]);
    });
  });

  test("retains only the first failure beside the current receipt", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const file: string = path.join(root, "check.json");
      await writeProductionCheckReceipt(file, "fail 1", true);
      await writeProductionCheckReceipt(file, "fail 2", true);
      await writeProductionCheckReceipt(file, "pass", false);
      assert.equal(await fs.readFile(file, "utf8"), "pass");
      assert.equal(await fs.readFile(path.join(root, "check.first-failure.json"), "utf8"), "fail 1");
      assert.deepEqual((await fs.readdir(root)).sort(), ["check.first-failure.json", "check.json"]);
    });
  });

  test.each(["abort", "install", "issued"])("preserves the receipt transaction on %s", async (phase) => {
    await withRoot(async (root) => {
      const file = path.join(root, "check.json");
      await fs.writeFile(file, "previous");
      const controller = new AbortController();
      const reason = new Error(phase);
      const write = fsDefault.writeFile;
      const rename = fsDefault.rename;
      const staging = vi.spyOn(fsDefault, "writeFile").mockImplementation(async (...args) => {
        await write(...args);
        if (phase === "abort" && path.basename(String(args[0])) === "first") controller.abort(reason);
      });
      const install = vi.spyOn(fsDefault, "rename").mockImplementation(async (from, to) => {
        if (to === file) {
          if (phase === "install") throw reason;
          if (phase === "issued") controller.abort(reason);
        }
        await rename(from, to);
      });
      syncBuiltinESMExports();
      try {
        const pending = writeProductionCheckReceipt(file, "failure", true, controller.signal);
        if (phase === "issued") {
          await pending;
          assert.equal(await fs.readFile(path.join(root, "check.first-failure.json"), "utf8"), "failure");
          assert.equal(await fs.readFile(file, "utf8"), "failure");
        } else {
          await assert.rejects(pending, (error) => error === reason);
          assert.deepEqual(await fs.readdir(root), ["check.json"]);
          assert.equal(await fs.readFile(file, "utf8"), "previous");
        }
      } finally {
        staging.mockRestore();
        install.mockRestore();
        syncBuiltinESMExports();
      }
    });
  });

  test("removes its temporary file when the receipt cannot be installed", async () => {
    await withRoot(async (root: string): Promise<void> => {
      // A folder at the receipt path refuses the rename.
      const file: string = path.join(root, "check.json");
      await fs.mkdir(file);
      await fs.writeFile(path.join(file, "keep"), "");
      await assert.rejects(writeProductionCheckReceipt(file, "data", false));
      assert.deepEqual(await fs.readdir(root), ["check.json"]);
    });
  });

  test("keeps the previous receipt and removes its temporary file when installation fails", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const file: string = path.join(root, "check.json");
      await writeProductionCheckReceipt(file, "first", false);
      const rename = fsDefault.rename;
      const spy = vi.spyOn(fsDefault, "rename").mockImplementation(async (from, to) => {
        if (String(to) === file) throw new Error("cannot install");
        await rename(from, to);
      });
      syncBuiltinESMExports();
      try {
        await assert.rejects(
          writeProductionCheckReceipt(file, "second", false),
          /cannot install/u,
        );
        assert.equal(await fs.readFile(file, "utf8"), "first");
        assert.deepEqual(await fs.readdir(root), ["check.json"]);
      } finally {
        spy.mockRestore();
        syncBuiltinESMExports();
      }
    });
  });
});

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-receipt-"));
  try {
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
