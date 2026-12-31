import assert from "node:assert/strict";
import * as fs from "node:fs";
import nodeModule from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, test, vi, type MockInstance } from "vitest";

import { removeRunFolder } from "./removeRunFolder.ts";
import { runNamedProgram } from "./runNamedProgram.ts";
import { workspaceEntries } from "./workspaceEntries.ts";

const ARGUMENTS: string[] = process.argv;

afterEach((): void => {
  process.argv = ARGUMENTS;
  vi.restoreAllMocks();
});

/**
 * The bundler of the workspace below. It writes each entry as it stands and, as esbuild does
 * with a module that several entries share, leaves one copy of `lib` that the others name.
 */
const BUNDLER: string = `
  const fs = require("node:fs");
  const path = require("node:path");
  exports.build = async ({ entryPoints, outdir }) => {
    const shared = entryPoints.find((entry) => entry.in.endsWith("index.ts")).out;
    for (const entry of entryPoints)
      fs.writeFileSync(
        path.join(outdir, entry.out + ".mjs"),
        fs.readFileSync(entry.in, "utf8").replaceAll('"lib"', '"./' + shared + '.mjs"'),
      );
  };
  exports.stop = async () => console.log("bundler stopped");
`;

/** A package `app` that links `lib`, both published as TypeScript sources. */
async function withWorkspace(
  run: (app: string, lib: string) => void | Promise<void>,
): Promise<void> {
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
    write(path.join(lib, "index.ts"), "export const seen = [];\n");
    write(
      path.join(lib, "tool.ts"),
      'import { seen } from "lib";\nexport const add = (text) => seen.push(text);\n',
    );
    link(lib, path.join(app, "node_modules", "lib"));
    link(app, path.join(lib, "node_modules", "app"));
    write(path.join(app, "node_modules", "vitest", "package.json"), "{}");
    write(path.join(app, "node_modules", "vite", "package.json"), "{}");
    write(path.join(app, "node_modules", "esbuild", "index.js"), BUNDLER);
    await run(app, lib);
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

/** A program that adds its arguments by the tool of `lib` and says what `lib` has seen. */
function program(tool: string): string {
  return [
    'import { seen } from "lib";',
    `const tool = await import(${JSON.stringify(tool)});`,
    "for (const text of process.argv.slice(2)) tool.add(text);",
    'console.log(seen.join(" "));',
  ].join("\n");
}

/**
 * Run `main.ts` of a package as a process of its own would, with the arguments `one` and `two`.
 *
 * @returns What it said, and the bundles that were left when the process ended.
 */
async function runMain(
  app: string,
): Promise<{ said: string[]; left: string[] }> {
  const waiting: Set<ReturnType<typeof process.listeners>[number]> =
    new Set(process.listeners("exit"));
  const hooks: MockInstance<typeof nodeModule.registerHooks> = vi.spyOn(
    nodeModule,
    "registerHooks",
  );
  nodeModule.syncBuiltinESMExports();
  const said: string[] = [];
  vi.spyOn(console, "log").mockImplementation(
    (line: string): void => void said.push(line),
  );
  vi.spyOn(process, "cwd").mockReturnValue(app);
  vi.spyOn(process, "setSourceMapsEnabled").mockImplementation((): void => {});
  process.argv = [process.execPath, "source.ts", "main.ts", "one", "two"];
  try {
    await runNamedProgram();
  } finally {
    for (const { value } of hooks.mock.results) value.deregister();
    vi.restoreAllMocks();
    nodeModule.syncBuiltinESMExports();
    for (const ends of process.listeners("exit"))
      if (!waiting.has(ends)) {
        process.removeListener("exit", ends);
        ends.call(process, 0);
      }
  }
  return {
    said,
    left: fs.readdirSync(
      path.join(app, "node_modules", ".cache", "automovie", "run"),
    ),
  };
}

test("lists the sources of a package and of every workspace package it reaches", async (): Promise<void> => {
  await withWorkspace((app: string, lib: string): void => {
    assert.deepEqual(workspaceEntries(app), [
      path.join(app, "main.ts"),
      path.join(lib, "index.ts"),
      path.join(lib, "tool.ts"),
    ]);
  });
});

test("runs a program from its current sources with one instance of each module, and leaves no bundle", async (): Promise<void> => {
  await withWorkspace(async (app: string, lib: string): Promise<void> => {
    write(path.join(app, "main.ts"), program("lib/tool"));
    assert.deepEqual(await runMain(app), { said: ["bundler stopped", "one two"], left: [] });
    write(path.join(lib, "tool.ts"), 'import { seen } from "lib";\nexport const add = (text) => seen.unshift(text);\n');
    assert.deepEqual(await runMain(app), { said: ["bundler stopped", "two one"], left: [] });
  });
});

test("serves a module from the bundle when the program names its file", async (): Promise<void> => {
  await withWorkspace(async (app: string, lib: string): Promise<void> => {
    write(path.join(app, "main.ts"), program(path.join(lib, "tool.ts")));
    assert.ok((await runMain(app)).said.includes("one two"));
  });
});
