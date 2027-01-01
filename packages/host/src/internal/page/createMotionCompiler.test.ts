import assert from "node:assert/strict";
import * as fs from "node:fs";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, test } from "vitest";

import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { IMotionCompiler } from "./IMotionCompiler";
import { createCompilerStorage } from "./createCompilerStorage";
import { createMotionCompiler } from "./createMotionCompiler";

/** What the compiler that stands in opens: the session's name, its identity and whether its compiler is closed. */
interface IOpened {
  readonly entry: string;
  readonly identity: { readonly productionDigest: string; readonly compilerDigest: string };
  readonly closed: () => boolean;
}

let root: string;
let source: string;
/** Identity of the SDK. A queue of further ones is read one by one before it. */
let identity: string;
let coming: string[];

/** Bundles are the file itself, and `built` counts them. */
const ESBUILD: string = `const fs = require("node:fs");
exports.version = "1.0.0";
exports.built = 0;
exports.build = async ({ entryPoints: [entry] }) => {
  ++exports.built;
  return { outputFiles: [{ contents: new Uint8Array(fs.readFileSync(entry)) }], metafile: { inputs: { "sdk/one.js": {}, "sdk/two.js": {} } } };
};`;

function compilerOf(comment: string): string {
  return `// ${comment}
exports.AutoMovieCompiler = class {
  constructor({ identity }) { this.identity = identity; this.isClosed = false; }
  open(entry) { return { entry, identity: this.identity(entry), closed: () => this.isClosed }; }
  close() { this.isClosed = true; }
};`;
}

function install(name: string, text: string): string {
  const folder: string = path.join(root, "node_modules", ...name.split("/"));
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, "package.json"), JSON.stringify({ name, version: "1.0.0", main: "index.js" }));
  const file: string = path.join(folder, "index.js");
  fs.writeFileSync(file, text);
  return file;
}

beforeEach((): void => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-motion-compiler-"));
  fs.writeFileSync(path.join(root, "package.json"), "{}");
  install("esbuild", ESBUILD);
  source = install("@automovie/compiler", compilerOf("one"));
  identity = "sdk-one";
  coming = [];
});

afterEach((): void => {
  fs.rmSync(root, { recursive: true, force: true });
});

function built(): number {
  return createRequire(path.join(root, "package.json"))("esbuild").built;
}

/** The compiler as a process that starts now follows it. */
function start(write: (line: string) => void = assert.fail): IMotionCompiler {
  return createMotionCompiler({
    root,
    sdkIdentity: async (): Promise<string> => coming.shift() ?? identity,
    storage: createCompilerStorage(root),
    production: (entry: string): string => `sources of ${entry}`,
    write,
  });
}

async function open(compiler: IMotionCompiler): Promise<IOpened & { readonly program: string }> {
  const { program, open: session } = await compiler.load();
  return { ...(session("ball.ts") as unknown as IOpened), program };
}

describe("createMotionCompiler", (): void => {
  test("reports a damaged compiler digest once and repairs it for later readers", async () => {
    const lines: string[] = [];
    async function identify() {
      const compiler = start((line) => lines.push(line));
      try {
        return await compiler.identify();
      } finally {
        compiler.close();
      }
    }
    const first = await identify();
    assert.deepEqual(await identify(), first);
    assert.equal(built(), 1);
    assert.equal(lines.length, 0);
    const cache = readProductionLayout(root).cache("compiler");
    const [entry] = fs.readdirSync(cache);
    fs.truncateSync(path.join(cache, entry!), 18);
    assert.deepEqual(await identify(), first);
    assert.deepEqual(await identify(), first);
    assert.equal(built(), 2);
    assert.equal(lines.length, 1);
    assert.match(lines[0]!, /compiler.*damaged/u);
  });

  test("bundles the compiler of an SDK once, and later processes only to load it", async (): Promise<void> => {
    const first: IMotionCompiler = start();
    const known = await first.identify();
    assert.deepEqual(known.inputs, ["one.js", "two.js"].map((file: string): string => path.join(root, "sdk", file)));
    const opened = await open(first);
    assert.equal(opened.program, known.program);
    assert.equal(opened.entry, "ball.ts");
    assert.equal(opened.identity.productionDigest, "sources of ball.ts");
    assert.deepEqual(await first.identify(), known);
    assert.equal(built(), 1);
    first.close();
    assert.equal(opened.closed(), true);

    const second: IMotionCompiler = start();
    assert.deepEqual(await second.identify(), known);
    assert.equal(built(), 1);
    assert.equal((await open(second)).program, known.program);
    assert.equal(built(), 1);
    second.close();
  });

  test("keeps its sessions while the bytes stay, and loads another compiler for others", async (): Promise<void> => {
    const compiler: IMotionCompiler = start();
    const { program } = await compiler.identify();
    const opened = await open(compiler);

    identity = "sdk-same-bytes";
    assert.equal((await compiler.identify()).program, program);
    await open(compiler);
    assert.equal(opened.closed(), false);
    assert.equal(built(), 2);

    const restarted = start();
    assert.equal((await restarted.identify()).program, program);
    assert.equal((await open(restarted)).program, program);
    assert.equal(built(), 2);
    restarted.close();

    identity = "sdk-two";
    fs.writeFileSync(source, compilerOf("two"));
    const changed: string = (await compiler.identify()).program;
    assert.notEqual(changed, program);
    const next = await open(compiler);
    assert.equal(next.program, changed);
    assert.ok(changed.includes(next.identity.compilerDigest));
    assert.deepEqual([opened.closed(), next.closed()], [true, false]);
    compiler.close();
  });

  test("stores nothing under an identity that an edit replaced during the build", async (): Promise<void> => {
    const compiler: IMotionCompiler = start();
    coming = ["sdk-one", "sdk-edited"];
    const { program } = await compiler.identify();
    compiler.close();
    fs.writeFileSync(source, compilerOf("two"));
    const later: IMotionCompiler = start();
    assert.notEqual((await later.identify()).program, program);
    later.close();
  });
});
