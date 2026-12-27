import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "vitest";

import { nodeTarget } from "./nodeTarget.ts";

test("compiles a package's tests for the oldest Node its manifest supports", (): void => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "engines-"));
  try {
    for (const [node, target] of [
      [">=22.12", "node22.12"],
      [">=24", "node24"],
      ["^24.1.0 || ^22.23.2", "node22.23.2"],
      ["<26.1 >= 22.4", "node22.4"],
    ] as const) {
      fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ engines: { node } }));
      assert.equal(nodeTarget(root), target);
    }
    fs.writeFileSync(path.join(root, "package.json"), "{}");
    assert.throws(() => nodeTarget(root), /package\.json states no Node version/u);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
