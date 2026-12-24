import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { planInspectCaptureCommand } from "./planInspectCaptureCommand";

describe("planInspectCaptureCommand", () => {
  test("names the automovie bin when the launcher is not built", () => {
    withRoot((root: string): void => {
      assert.deepEqual(
        planInspectCaptureCommand({
          executable: path.join(root, "launch.js"),
          module: "src/film.ts",
          props: "case.json",
        }),
        ["automovie", "capture", "--module=src/film.ts", "--props=case.json"],
      );
    });
  });

  test("runs the launcher's executable with this Node, and omits absent props", () => {
    withRoot((root: string): void => {
      const executable: string = path.join(root, "launch.js");
      fs.writeFileSync(executable, "");
      assert.deepEqual(
        planInspectCaptureCommand({
          executable,
          module: "src/film.ts",
          props: null,
        }),
        [
          process.execPath,
          executable,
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
