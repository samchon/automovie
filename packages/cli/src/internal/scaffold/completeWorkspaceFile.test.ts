import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "vitest";
import { parse } from "yaml";

import { completeWorkspaceFile } from "./completeWorkspaceFile";

test("adds catalogs and one uncovered member once and leaves no pending file", (): void => {
  const root: string = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "automovie-catalogs-")),
  );
  try {
    const file: string = path.join(root, "pnpm-workspace.yaml");
    fs.writeFileSync(file, "packages:\n  - films/* # features\n");
    assert.equal(completeWorkspaceFile(file, "ads/rain"), true);
    const completed: string = fs.readFileSync(file, "utf8");
    assert.deepEqual(parse(completed).packages, ["films/*", "ads/rain"]);
    assert.ok(completed.includes("# features"));
    assert.ok(parse(completed).catalogs.automovie);

    // A complete file is left byte for byte.
    assert.equal(completeWorkspaceFile(file, "films/rain"), false);
    assert.equal(completeWorkspaceFile(file), false);
    assert.equal(fs.readFileSync(file, "utf8"), completed);
    assert.deepEqual(fs.readdirSync(root), ["pnpm-workspace.yaml"]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
