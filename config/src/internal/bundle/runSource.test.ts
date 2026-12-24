import assert from "node:assert/strict";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "vitest";

import { removeRunFolder } from "./removeRunFolder";
import { workspaceEntries } from "./workspaceEntries";

/** A package `app` that links `lib`, both published as TypeScript sources. */
function withWorkspace(run: (app: string, lib: string) => void): void {
  const root: string = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "run-source-")),
  );
  try {
    const [app, lib]: [string, string] = [
      path.join(root, "app"),
      path.join(root, "lib"),
    ];
    write(
      path.join(app, "package.json"),
      JSON.stringify({
        main: "main.ts",
        engines: { node: ">=22" },
        dependencies: { lib: "workspace:*", vitest: "*", absent: "*" },
      }),
    );
    write(
      path.join(lib, "package.json"),
      JSON.stringify({
        name: "lib",
        exports: {
          ".": "./index.ts",
          "./tool": "./tool.ts",
          "./data": "./data.json",
        },
        devDependencies: { app: "workspace:*" },
      }),
    );
    write(path.join(lib, "index.ts"), "export const seen: string[] = [];\n");
    write(
      path.join(lib, "tool.ts"),
      'import { seen } from "./index";\nexport const add = (text: string): number => seen.push(text);\n',
    );
    link(lib, path.join(app, "node_modules", "lib"));
    link(app, path.join(lib, "node_modules", "app"));
    link(
      fs.realpathSync(path.join(process.cwd(), "node_modules", "vitest")),
      path.join(app, "node_modules", "vitest"),
    );
    run(app, lib);
  } finally {
    removeRunFolder(root);
  }
}

function write(file: string, text: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function link(target: string, at: string): void {
  fs.mkdirSync(path.dirname(at), { recursive: true });
  fs.symlinkSync(target, at, "junction");
}

test("lists the sources of a package and of every workspace package it reaches", (): void => {
  withWorkspace((app: string, lib: string): void => {
    assert.deepEqual(workspaceEntries(app), [
      path.join(app, "main.ts"),
      path.join(lib, "index.ts"),
      path.join(lib, "tool.ts"),
    ]);
  });
});

test("runs a program from its current sources with one instance of each module, and leaves no bundle", (): void => {
  withWorkspace((app: string, lib: string): void => {
    write(path.join(app, "main.ts"), [
      'import { seen } from "lib";',
      "async function main(): Promise<void> {",
      '  const name: string = ["lib", "tool"].join("/");',
      "  const tool = await import(name);",
      "  for (const text of process.argv.slice(2)) tool.add(text);",
      '  console.log(seen.join(" "));',
      "}",
      "void main();",
    ].join("\n"));
    write(path.join(app, "source.ts"), [
      `import { runProgram } from ${JSON.stringify(pathToFileURL(path.join(process.cwd(), "src", "vitest", "runProgram.ts")).href)};`,
      "void runProgram();",
    ].join("\n"));
    function run(): string {
      const { status, stdout, stderr }: SpawnSyncReturns<string> = spawnSync(
        process.execPath,
        ["source.ts", "main.ts", "one", "two"],
        { cwd: app, encoding: "utf8" },
      );
      assert.equal(status, 0, stderr);
      return stdout.trim();
    }
    assert.equal(run(), "one two");
    write(path.join(lib, "tool.ts"), 'import { seen } from "./index";\nexport const add = (text: string): number => seen.unshift(text);\n');
    assert.equal(run(), "two one");
    assert.deepEqual(
      fs.readdirSync(path.join(app, "node_modules", ".cache", "automovie", "run")),
      [],
    );
  });
});
