import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "vitest";
import { parse } from "yaml";

import type { IWorkspaceCompletion } from "./IWorkspaceCompletion";
import { completeWorkspaceFile } from "./completeWorkspaceFile";
import { planWorkspaceFile } from "./planWorkspaceFile";

test("adds catalogs and one uncovered member once and leaves no pending file", (): void => {
  const root: string = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "automovie-catalogs-")),
  );
  try {
    const file: string = path.join(root, "pnpm-workspace.yaml");
    fs.writeFileSync(file, "packages:\n  - films/* # features\n");
    const plan: IWorkspaceCompletion = planWorkspaceFile(file, "ads/rain");
    assert.equal(completeWorkspaceFile(plan), true);
    const completed: string = fs.readFileSync(file, "utf8");
    assert.deepEqual(parse(completed).packages, ["films/*", "ads/rain"]);
    assert.ok(completed.includes("# features"));
    assert.ok(parse(completed).catalogs.automovie);

    // A complete file is left byte for byte.
    assert.equal(completeWorkspaceFile(planWorkspaceFile(file, "films/rain")), false);
    assert.equal(completeWorkspaceFile(planWorkspaceFile(file)), false);
    assert.equal(fs.readFileSync(file, "utf8"), completed);

    // A plan of a text that another writer has replaced since is not written.
    const edited: string = `${completed}# mine\n`;
    fs.writeFileSync(file, edited);
    assert.throws(() => completeWorkspaceFile(plan), /changed during install/u);
    assert.equal(fs.readFileSync(file, "utf8"), edited);
    assert.deepEqual(fs.readdirSync(root), ["pnpm-workspace.yaml"]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
