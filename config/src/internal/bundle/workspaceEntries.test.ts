import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "vitest";

import { workspaceEntries } from "./workspaceEntries.ts";

test("a program can load what its own tools need, and not what the tests of another package need", (): void => {
  const root: string = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "entries-")),
  );
  const publish = (
    name: string,
    needs: { dependencies?: Record<string, string>; devDependencies?: Record<string, string> },
  ): string => {
    const folder: string = path.join(root, name);
    fs.mkdirSync(path.join(folder, "node_modules"), { recursive: true });
    fs.writeFileSync(
      path.join(folder, "package.json"),
      JSON.stringify({ name, main: "index.ts", ...needs }),
    );
    return folder;
  };
  const link = (from: string, to: string): void =>
    fs.symlinkSync(
      path.join(root, to),
      path.join(root, from, "node_modules", to),
      "junction",
    );
  try {
    publish("app", {
      dependencies: { lib: "*" },
      devDependencies: { tool: "*" },
    });
    publish("lib", { devDependencies: { bench: "*" } });
    publish("tool", {
      dependencies: { base: "*" },
      devDependencies: { bench: "*" },
    });
    publish("bench", {});
    publish("base", {});
    link("app", "lib");
    link("app", "tool");
    link("lib", "bench");
    link("tool", "base");
    link("tool", "bench");
    assert.deepEqual(
      workspaceEntries(path.join(root, "app")),
      ["app", "lib", "tool", "base"].map((name: string): string =>
        path.join(root, name, "index.ts"),
      ),
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
