import { AutoMovieTemplateScaffold } from "@automovie/template";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { completeScaffoldCatalogs } from "./completeScaffoldCatalogs";

describe("completeScaffoldCatalogs", () => {
  test("replaces the file with its completed catalogs once and leaves no pending file", () => {
    const root: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "automovie-catalogs-")));
    try {
      const file: string = path.join(root, "pnpm-workspace.yaml");
      const source: string = "packages:\n  - movies/*/*\n";
      fs.writeFileSync(file, source);
      const completed: string = AutoMovieTemplateScaffold.renderWorkspace({ type: "complete", directory: root, source });
      assert.notEqual(completed, source);

      assert.equal(completeScaffoldCatalogs(file), true);
      assert.equal(fs.readFileSync(file, "utf8"), completed);
      assert.deepEqual(fs.readdirSync(root), ["pnpm-workspace.yaml"]);

      // A complete file is left byte for byte.
      assert.equal(completeScaffoldCatalogs(file), false);
      assert.equal(fs.readFileSync(file, "utf8"), completed);
      assert.deepEqual(fs.readdirSync(root), ["pnpm-workspace.yaml"]);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
