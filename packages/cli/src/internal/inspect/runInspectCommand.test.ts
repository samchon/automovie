import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { runInspectCommand } from "./runInspectCommand";

/*
 * The production's Render reads `key=value` arguments and writes a request
 * back as its subject pair. Its Vite records the served page's script and
 * port and appends calls to `globalThis.automovieInspectLog`.
 */
const RENDER: string = `
module.exports = {
  AutoMovieRenderCapture: {
    readArguments: (args) => new Map(args.map((arg) => arg.split("="))),
    parsePlanRequest: (values) => ({ subject: values.get("subject") ?? null }),
    formatPlanRequest: (request) => (request.subject === null ? [] : [["subject", request.subject]]),
  },
};
`;
const VITE: string = `
const fs = require("node:fs");
const path = require("node:path");
const log = () => (globalThis.automovieInspectLog ??= []);
module.exports = {
  createServer: async (config) => {
    log().push("serve " + config.server.port + " " + fs.readFileSync(path.join(config.root, "main.js"), "utf8").match(/captureCommand: (.*),/)[1]);
    return { listen: async () => { log().push("listen"); }, close: async () => { log().push("close"); } };
  },
};
`;

declare global {
  // eslint-disable-next-line no-var
  var automovieInspectLog: string[] | undefined;
}

/** Run the command, stop it with SIGINT once it has printed, and return its output. */
async function inspect(root: string, args: string[], directory: string): Promise<{ status: number; output: string }> {
  const written: string[] = [];
  const write = process.stdout.write;
  process.stdout.write = ((text: string): boolean => {
    written.push(text);
    if (text.endsWith("Press Ctrl+C to stop.\n")) setImmediate(() => process.emit("SIGINT"));
    return true;
  }) as typeof process.stdout.write;
  try {
    const status: number = await runInspectCommand({ root, args }, directory);
    return { status, output: written.join("") };
  } finally {
    process.stdout.write = write;
  }
}

describe("runInspectCommand", () => {
  test("serves the module, prints its Inspector address with the request, and closes on interrupt", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await fs.writeFile(path.join(root, "case.json"), '{"take":2}');
      const listeners: [number, number] = [process.listenerCount("SIGINT"), process.listenerCount("SIGTERM")];
      const { status, output } = await inspect(
        root,
        ["module=src/film.ts", "port=5174", "props=case.json", "subject=hero"],
        path.join(root, "nowhere", "inspect"),
      );
      assert.equal(status, 0);
      assert.equal(output, "inspect src/film.ts: http://127.0.0.1:5174/?subject=hero\nPress Ctrl+C to stop.\n");
      // Without an installed CLI build beside the command, the capture command names the bin.
      assert.deepEqual(globalThis.automovieInspectLog, [
        'serve 5174 ["automovie","capture","--module=src/film.ts","--props=case.json"]',
        "listen",
        "close",
      ]);
      // Both interrupt handlers are removed once the session ends.
      assert.deepEqual([process.listenerCount("SIGINT"), process.listenerCount("SIGTERM")], listeners);
    });
  });

  test("launches the capture through the CLI build beside the command when it exists", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const cli: string = path.join(root, "cli");
      await fs.mkdir(path.join(cli, "lib"), { recursive: true });
      await fs.writeFile(path.join(cli, "lib", "bin.js"), "");
      await inspect(root, ["module=src/film.ts", "port=5174"], path.join(cli, "lib", "inspect"));
      assert.equal(
        globalThis.automovieInspectLog![0],
        `serve 5174 ${JSON.stringify([process.execPath, path.join(cli, "lib", "bin.js"), "capture", "--module=src/film.ts"])}`,
      );
    });
  });

  test("refuses unreadable props before serving anything", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await fs.writeFile(path.join(root, "broken.json"), "{");
      for (const props of ["broken.json", "absent.json"])
        await assert.rejects(
          runInspectCommand({ root, args: ["module=src/film.ts", `props=${props}`] }, root),
          { message: `Inspect --props ${path.join(root, props)} is not a readable JSON file` },
        );
      assert.equal(globalThis.automovieInspectLog, undefined);
    });
  });
});

async function withProduction(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "automovie-inspect-")));
  globalThis.automovieInspectLog = undefined;
  try {
    await fs.writeFile(path.join(root, "package.json"), '{"name":"film"}');
    await fs.mkdir(path.join(root, "src"));
    await fs.writeFile(path.join(root, "src", "film.ts"), "export const subjects = () => [];\n");
    for (const [name, text] of [
      ["@automovie/render", RENDER],
      ["vite", VITE],
    ] as const) {
      const folder: string = path.join(root, "node_modules", ...name.split("/"));
      await fs.mkdir(folder, { recursive: true });
      await fs.writeFile(path.join(folder, "package.json"), JSON.stringify({ name, main: "index.js" }));
      await fs.writeFile(path.join(folder, "index.js"), text);
    }
    await run(root);
  } finally {
    globalThis.automovieInspectLog = undefined;
    await fs.rm(root, { recursive: true, force: true });
  }
}
