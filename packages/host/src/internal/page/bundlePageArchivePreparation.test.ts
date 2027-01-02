import type * as Esbuild from "esbuild";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, test } from "vitest";

import { bundlePageArchivePreparation } from "./bundlePageArchivePreparation";

/** One file that esbuild emits, by its path from the production. */
interface IEmitted {
  readonly text: string;
  readonly imports?: readonly { readonly path: string; readonly external?: boolean }[];
}

let root: string;
let entry: string;
/** What the bundling of the preparation and its stages emits. */
let emitted: Record<string, IEmitted>;
/** The source that a plugin gave for each made-up module. */
let loaded: Record<string, string>;

beforeEach((): void => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-stages-"));
  entry = path.join(root, "prepare.ts");
  fs.writeFileSync(entry, "export const prepareArchive = () => 1;\n");
  loaded = {};
});

afterEach((): void => fs.rmSync(root, { recursive: true, force: true }));

describe("bundlePageArchivePreparation", (): void => {
  test("starts a preparation without a list of stages with no digest, and tells its files", async (): Promise<void> => {
    emitted = { "stdin.js": { text: "harness();" } };
    const told: string[] = [];
    const script: string = await bundlePageArchivePreparation(
      esbuildOf([]), root, entry, "sentinel:", (files) => told.push(...files),
    );
    assert.equal(script, "harness();\nmodule.exports.start({});\n");
    // The list is told although it is absent, since a new one changes the script.
    assert.ok(told.includes(path.join(root, "prepare.stages.ts")));
    assert.ok(told.includes(path.join(root, "stdin.js")));
    assert.ok(loaded["stdin"]!.includes(`import { prepareArchive } from ${JSON.stringify(entry.replaceAll("\\", "/"))};`));
    assert.ok(loaded["stdin"]!.includes('"sentinel:"'));
  });

  describe("with stages out of modules of their own", (): void => {
    const LIST: string = 'export { cut } from "./cut";\nexport { sewCloth as sew } from "./sew"; // "a"\n';
    const split = (chunk: string, shared: string): Record<string, IEmitted> => ({
      "prepare-archive.js": { text: `import "./${chunk}";\nharness();`, imports: [{ path: chunk }] },
      "stage-cut.js": { text: `import "./${chunk}";\ncut();`, imports: [{ path: chunk }] },
      "stage-sew.js": { text: 'import "three";\nsew();', imports: [{ path: "three", external: true }] },
      [chunk]: { text: shared },
    });

    test("each stage gets the digest of what it reaches, whatever a shared part is named", async (): Promise<void> => {
      emitted = split("chunk-A.js", "shared(1);");
      const [script, first] = await bundle(LIST, ["cut", "sew"]);
      assert.deepEqual(Object.keys(first).sort(), ["cut", "sew"]);
      assert.ok(script.includes("shared(1);") && script.includes("harness();"));
      assert.equal(loaded["automovie-stage:cut"], 'export { cut } from "./cut";');
      assert.equal(loaded["automovie-stage:sew"], 'export { sewCloth as sew } from "./sew";');

      emitted = split("chunk-B.js", "shared(1);");
      assert.deepEqual((await bundle(LIST, ["cut", "sew"]))[1], first);

      emitted = split("chunk-A.js", "shared(2);");
      const [, edited] = await bundle(LIST, ["cut", "sew"]);
      assert.notEqual(edited["cut"], first["cut"]);
      assert.equal(edited["sew"], first["sew"]);
    });

    test("a stage that reaches a missing part has no digest, and a preparation that does fails", async (): Promise<void> => {
      const rest: Record<string, IEmitted> = split("chunk-A.js", "shared(1);");
      delete rest["chunk-A.js"];
      emitted = { ...rest, "prepare-archive.js": { text: "harness();" } };
      assert.deepEqual(Object.keys((await bundle(LIST, ["cut", "sew"]))[1]), ["sew"]);
      emitted = rest;
      await assert.rejects(bundle(LIST, ["cut", "sew"]), /missing emitted chunk "chunk-A\.js"/u);
    });
  });

  test("a stage that stands in the list itself gets the digest of its own bundle", async (): Promise<void> => {
    emitted = {
      "stdin.js": { text: "harness();" },
      "stage-cut.js": { text: "cut();" },
      "stage-sew.js": { text: "sew();" },
    };
    const [script, programs] = await bundle(
      'export { cut } from "./cut";\nexport const sew = () => 2;\n', ["cut", "sew"],
    );
    assert.ok(script.startsWith("harness();\n"));
    assert.deepEqual(programs, {
      cut: createHash("sha256").update("cut();").digest("hex"),
      sew: createHash("sha256").update("sew();").digest("hex"),
    });
    assert.equal(
      loaded["automovie-stage:sew"],
      `export { sew } from ${JSON.stringify(path.join(root, "prepare.stages.ts").replaceAll("\\", "/"))};`,
    );
  });
});

/** Bundle with a list of stages, and read the digests that the script starts with. */
async function bundle(
  list: string,
  names: readonly string[],
): Promise<[script: string, programs: Record<string, string>]> {
  fs.writeFileSync(path.join(root, "prepare.stages.ts"), list);
  const script: string = await bundlePageArchivePreparation(esbuildOf(names), root, entry, "sentinel:");
  const start: RegExpExecArray | null = /module\.exports\.start\((\{.*\})\);\n$/u.exec(script);
  assert.ok(start);
  return [script, JSON.parse(start[1]!) as Record<string, string>];
}

type Hook = [
  options: { readonly filter: RegExp; readonly namespace?: string },
  answer: (args: { path: string; importer: string; resolveDir: string }) =>
    Partial<Record<"path" | "namespace" | "contents", string>> | undefined,
];

/**
 * Stand in for esbuild: it asks the plugins for every made-up module and answers
 * with what the test wrote. Only the last step, which links emitted files, is played.
 *
 * @param exports What the list of stages exports.
 */
function esbuildOf(exports: readonly string[]): typeof Esbuild {
  async function build(options: Esbuild.BuildOptions): Promise<object> {
    // The list alone is read without a plugin.
    if (options.plugins === undefined)
      return {
        outputFiles: [{ text: fs.readFileSync((options.entryPoints as string[])[0]!, "utf8") }],
        metafile: { outputs: { "prepare.stages.js": { exports } } },
      };
    const resolves: Hook[] = [];
    const loads: Hook[] = [];
    const ends: ((result: object) => void)[] = [];
    // esbuild reads a filter as a Go expression, and refuses a flag of ours.
    const add = (hooks: Hook[]) => (...hook: Hook): void => {
      assert.equal(hook[0].filter.flags, "");
      hooks.push(hook);
    };
    for (const plugin of options.plugins)
      await plugin.setup({
        initialOptions: options,
        onResolve: add(resolves),
        onLoad: add(loads),
        onEnd: (end: (result: object) => void) => ends.push(end),
      } as unknown as Esbuild.PluginBuild);
    function ask(hooks: readonly Hook[], name: string, namespace?: string, importer: string = "") {
      // An observer may match every path and still leave resolution to the next plugin.
      for (const [rule, answer] of hooks) {
        if (rule.namespace !== undefined && rule.namespace !== namespace) continue;
        if (!rule.filter.test(name)) continue;
        const result = answer({ path: name, importer, resolveDir: options.absWorkingDir ?? root });
        if (hooks === resolves ? result?.path : result?.contents !== undefined) return result!;
      }
      assert.fail(`No plugin handled ${namespace ?? "file"}:${name}`);
    }
    const load = (name: string, namespace?: string, importer?: string): { path: string; contents: string } => {
      const { path: found, namespace: owner } = ask(resolves, name, namespace, importer);
      return { path: found!, contents: ask(loads, found!, owner).contents! };
    };
    const entries: string[] = (options.entryPoints as (string | { in: string })[] | undefined ?? [])
      .map((one) => (typeof one === "string" ? one : one.in));
    if (options.stdin !== undefined) loaded["stdin"] = options.stdin.contents.toString();
    const sources = entries.map((name) => ({ name, ...load(name) }));
    for (const { name, contents } of sources) loaded[name] = contents;
    if (options.format === "cjs" && options.stdin === undefined) {
      const [{ path: main, contents }] = sources as [(typeof sources)[0]];
      const parts: string[] = Array.from(contents.matchAll(/import "(\.[^"]+)"/gu), ([, name]) =>
        load(name!, "automovie-mem", main).contents);
      return { outputFiles: [{ text: [...parts, contents].join("\n") }] };
    }
    const outputs = Object.fromEntries(
      Object.entries(emitted).map(([name, { imports = [] }]) => [name, { imports }]),
    );
    for (const end of ends)
      end({ errors: [], metafile: { inputs: Object.fromEntries(Object.keys(emitted).map((name) => [name, {}])) } });
    return {
      outputFiles: Object.entries(emitted).map(([name, { text }]) => ({ path: path.join(root, name), text })),
      metafile: { outputs },
    };
  }
  return { build } as unknown as typeof Esbuild;
}
