import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "vitest";

import { hashPackageFiles } from "./hashPackageFiles";

test("lists a package in one order and writes each file down once, however deep it lies", async (): Promise<void> => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-package-files-"));
  const deep: string = "a/b/c/d/e";
  const { push } = Array.prototype;
  let written: number = 0;
  try {
    for (const file of [
      "package.json", "index.js", `${deep}/deep.js`, "a/near.js", "node_modules/other/index.js", ".git/HEAD",
    ]) {
      fs.mkdirSync(path.join(root, path.dirname(file)), { recursive: true });
      fs.writeFileSync(path.join(root, file), file);
    }
    // Every way to add a row to a list counts, so a row that is copied from list to list counts again.
    Array.prototype.push = function (this: unknown[], ...items: unknown[]): number {
      for (const item of items)
        if (Array.isArray(item) && item[1] === MARK) ++written;
      return push.apply(this, items);
    };
    const rows = await hashPackageFiles(root, "", async (): Promise<string> => MARK);
    Array.prototype.push = push;
    assert.deepEqual(rows, [
      [`${deep}/deep.js`, MARK], ["a/near.js", MARK], ["index.js", MARK], ["package.json", MARK],
    ]);
    assert.equal(written, rows.length);
    assert.deepEqual(await hashPackageFiles(root, "absent", async (): Promise<string> => MARK), []);
    assert.deepEqual(
      await hashPackageFiles(root, "a", async (): Promise<string> => MARK, (file) => file.endsWith("near.js")),
      [["a/near.js", MARK]],
    );
  } finally {
    Array.prototype.push = push;
    fs.rmSync(root, { recursive: true });
  }
});

/** The digest that this test gives every file. */
const MARK: string = "a digest of this test alone";
