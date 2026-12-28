import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "vitest";

import { exportedSources } from "./exportedSources.ts";
import { workspaceEntries } from "./workspaceEntries.ts";
import { workspacePackages } from "./workspacePackages.ts";

test("Compiler and Kinematics load one copy of shared trial inputs only for tests", () => {
  const entries = new Set<string>();
  for (const member of ["compiler", "kinematics"]) {
    const root = path.resolve(__dirname, "../../../../packages", member);
    const tools = workspacePackages(root, "own");
    const config = tools.find(({ manifest }) => manifest.name === "@automovie/config");
    assert.ok(config);
    const entry = exportedSources(config.manifest).get("./test-inputs");
    assert.ok(entry);
    const file = fs.realpathSync(path.join(config.folder, entry));
    assert.ok(workspaceEntries(root).includes(file));
    entries.add(file);
    assert.ok(!workspacePackages(root, "none").some(({ folder }) => folder === config.folder));
  }
  assert.equal(entries.size, 1);
});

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
