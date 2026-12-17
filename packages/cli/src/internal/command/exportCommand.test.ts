import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, test } from "vitest";

import { AutoMovieCliCommand } from "../../command/AutoMovieCliCommand";
import { runCliCommand } from "./runCliCommand";

describe("export launcher", (): void => {
  test("keeps host arguments in order, including Unicode paths", (): void => {
    const args: string[] = ["--module", "shot.ts", "--format", "gltf", "--out", "장면 1", "--report", "audit.json"];
    assert.deepEqual(AutoMovieCliCommand.readArguments(["export", ...args]), { command: "export", args });
  });

  test("only standalone help bypasses production resolution", async (): Promise<void> => {
    const root: string = join(tmpdir(), randomUUID());
    const invoke: (args: string[]) => Promise<number> = (args: string[]): Promise<number> =>
      runCliCommand(["node", "automovie", "export", ...args], __dirname, root);
    assert.equal(await invoke(["-h"]), 0);
    assert.equal(await invoke(["--help", "subject"]), 1);
    assert.equal(await invoke(["--module", "shot.ts", "--out", "delivery"]), 1);
    assert.equal(existsSync(root), false);
    assert.deepEqual(AutoMovieCliCommand.readArguments(["export", "--help"]), { command: "help" });
    assert.deepEqual(AutoMovieCliCommand.readArguments(["export", "--help", "subject"]), {
      command: "export", args: ["--help", "subject"],
    });
  });
});
