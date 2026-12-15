import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { planInspectCaptureCommand } from "./planInspectCaptureCommand";

describe("planInspectCaptureCommand", () => {
  test("names the automovie bin when no CLI build sits beside the command", () => {
    withRoot((root: string): void => {
      assert.deepEqual(
        planInspectCaptureCommand({
          inspectDirectory: path.join(root, "lib", "inspect"),
          module: "src/film.ts",
          props: "case.json",
        }),
        ["automovie", "capture", "--module=src/film.ts", "--props=case.json"],
      );
    });
  });

  test("runs the CLI build beside the command with this Node, and omits absent props", () => {
    withRoot((root: string): void => {
      fs.mkdirSync(path.join(root, "lib"));
      fs.writeFileSync(path.join(root, "lib", "bin.js"), "");
      assert.deepEqual(
        planInspectCaptureCommand({
          inspectDirectory: path.join(root, "lib", "inspect"),
          module: "src/film.ts",
          props: null,
        }),
        [
          process.execPath,
          path.join(root, "lib", "bin.js"),
          "capture",
          "--module=src/film.ts",
        ],
      );
    });
  });
});

function withRoot(run: (root: string) => void): void {
  const root: string = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "automovie-inspect-capture-")),
  );
  try {
    run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
