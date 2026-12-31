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

test("counts a link as what it names, ends a ring of links and keeps a link that names nothing", async (): Promise<void> => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-package-links-"));
  /** A junction on Windows, which needs no privilege, and a plain link elsewhere. */
  const link = (target: string, from: string): void =>
    fs.symlinkSync(path.join(root, target), path.join(root, from), "junction");
  try {
    for (const file of ["pkg/index.js", "pkg/a/x.js", "pkg/b/y.js", "shared/util.js"]) {
      fs.mkdirSync(path.join(root, path.dirname(file)), { recursive: true });
      fs.writeFileSync(path.join(root, file), file);
    }
    link("shared", "pkg/lib");
    link("pkg", "shared/back"); // back to the folder that the walk left
    link("pkg", "pkg/self"); // a folder that holds the link
    link("pkg/b", "pkg/a/toB");
    link("pkg/a", "pkg/b/toA");
    link("removed", "pkg/gone.js");
    assert.deepEqual(
      await hashPackageFiles(root, "pkg", async (file): Promise<string | null> =>
        fs.existsSync(file) ? MARK : null),
      [
        ["pkg/a/toB/y.js", MARK], ["pkg/a/x.js", MARK],
        ["pkg/b/toA/x.js", MARK], ["pkg/b/y.js", MARK],
        ["pkg/gone.js", null], ["pkg/index.js", MARK], ["pkg/lib/util.js", MARK],
      ],
    );
  } finally {
    fs.rmSync(root, { recursive: true });
  }
});

/** The digest that this test gives every file. */
const MARK: string = "a digest of this test alone";
