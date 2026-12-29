import type { AutoMovieHostProduction } from "../../../production/AutoMovieHostProduction";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import * as fs from "node:fs/promises";
import {
  createRequire,
  registerHooks,
  stripTypeScriptTypes,
  type ModuleHooks,
} from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "vitest";

import { createProductionCheckInputScope } from "../check/createProductionCheckInputScope";
import { loadProductionCheckModule } from "./loadProductionCheckModule";

describe("loadProductionCheckModule", () => {
  test.each([8, 16])("shares a loaded graph across %i checks but rejects a same-stamp edit", async (count) => {
    await withProduction(async (root) => {
      await write(root, "check.mjs", 'import "./input.mjs"; export default [];');
      await write(root, "input.mjs", "export default 1;");
      const loaded = await loadProductionCheckModule(root, "check.mjs");
      const scope = createProductionCheckInputScope(root);
      const module = { source: undefined, sources: loaded.sources };
      const graph = loaded.sources(undefined);
      assert.deepEqual([...graph.keys()], ["check.mjs", "input.mjs"]);
      for (let i = 0; i < count; ++i) {
        assert.equal(loaded.sources(undefined), graph);
        assert.deepEqual(await scope.hashInputs([], module), [...graph]);
      }
      const file = path.join(root, "input.mjs");
      const { mtime } = await fs.stat(file);
      await write(root, "input.mjs", "export default 2;");
      await fs.utimes(file, mtime, mtime);
      await assert.rejects(scope.hashInputs([], module), /changed after it loaded: input\.mjs/u);
    });
  });

  test("binds each local source the entry loaded to the bytes Node read, apart from installed packages", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const files: Record<
        "src/check.ts" | "src/target.ts" | "src/id.ts",
        string
      > = {
        "src/check.ts":
          'import { target } from "./target";\nimport { tag } from "dep";\nexport default [target(tag)];\n',
        "src/target.ts":
          'import { id } from "./id.ts";\nexport const target = (tag: string) => ({ id: id + tag, checks: [] });\n',
        "src/id.ts": 'export const id: string = "chair";\n',
      };
      for (const [file, text] of Object.entries(files))
        await write(root, file, text);
      await write(
        root,
        "node_modules/dep/package.json",
        '{"name":"dep","type":"module","exports":"./index.js"}',
      );
      await write(
        root,
        "node_modules/dep/index.js",
        'export const tag = "-1";\n',
      );

      const loaded: AutoMovieHostProduction.IChecks =
        await loadProductionCheckModule(root, "src/check.ts");
      assert.deepEqual(loaded.targets, [{ id: "chair-1", checks: [] }]);
      const digest = (file: keyof typeof files): [string, string] => [
        path.join(...file.split("/")),
        createHash("sha256").update(files[file]).digest("hex"),
      ];
      // Sorted by path, the entry's whole local graph.
      assert.deepEqual(
        [...loaded.sources(undefined)],
        [digest("src/check.ts"), digest("src/id.ts"), digest("src/target.ts")],
      );
      // A loaded source's own subtree.
      assert.deepEqual(
        [...loaded.sources(path.join(root, "src", "target.ts"))],
        [digest("src/id.ts"), digest("src/target.ts")],
      );
    });
  });

  test("binds a source a compiling runtime resolved without a format to its authored bytes", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const files: Record<"src/check.ts" | "src/target.ts", string> = {
        "src/check.ts":
          'import { target } from "./target";\nexport default [target];\n',
        "src/target.ts":
          'export const target: { id: string; checks: [] } = { id: "desk", checks: [] };\n',
      };
      for (const [file, text] of Object.entries(files))
        await write(root, file, text);

      // Like ttsx, rescue an extensionless import without naming its format
      // and serve every TypeScript source compiled.
      const runtime: ModuleHooks = registerHooks({
        resolve: (specifier, context, next) => {
          try {
            return next(specifier, context);
          } catch (error) {
            if (!specifier.startsWith("./")) throw error;
            return {
              shortCircuit: true,
              url: new URL(`${specifier}.ts`, context.parentURL).href,
            };
          }
        },
        load: (url, context, next) =>
          url.endsWith(".ts")
            ? {
                shortCircuit: true,
                format: "module",
                source: stripTypeScriptTypes(
                  readFileSync(fileURLToPath(url), "utf8"),
                ),
              }
            : next(url, context),
      });
      try {
        const loaded: AutoMovieHostProduction.IChecks =
          await loadProductionCheckModule(root, "src/check.ts");
        assert.deepEqual(loaded.targets, [{ id: "desk", checks: [] }]);
        assert.deepEqual(
          [...loaded.sources(undefined)],
          (["src/check.ts", "src/target.ts"] as const).map(
            (file): [string, string] => [
              path.join(...file.split("/")),
              createHash("sha256").update(files[file]).digest("hex"),
            ],
          ),
        );
      } finally {
        runtime.deregister();
      }
    });
  });

  test("tells a declaration where it stands and binds the source to its authored bytes", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await fs.mkdir(path.join(root, "node_modules"));
      await fs.symlink(
        path.dirname(createRequire(__filename).resolve("vite/package.json")),
        path.join(root, "node_modules", "vite"),
        "junction",
      );
      const source: string =
        'const target = (value: object): object => value;\nexport default [target({ id: "desk", checks: [] })];\n';
      await write(root, "src/check.ts", source);
      const loaded: AutoMovieHostProduction.IChecks =
        await loadProductionCheckModule(root, "src/check.ts");
      assert.deepEqual(loaded.targets, [
        {
          id: "desk",
          checks: [],
          location: { file: "src/check.ts", line: 2, column: 24 },
        },
      ]);
      assert.deepEqual(
        [...loaded.sources(undefined).values()],
        [createHash("sha256").update(source).digest("hex")],
      );
    });
  });

  test("reads the check kinds that the entry exports and refuses any other form", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await write(
        root,
        "src/kinds.mjs",
        'export const kinds = [{ kind: "compare" }];\nexport default [];\n',
      );
      assert.deepEqual(
        (await loadProductionCheckModule(root, "src/kinds.mjs")).kinds,
        [{ kind: "compare" }],
      );
      await write(
        root,
        "src/one.mjs",
        'export const kinds = { kind: "compare" };\nexport default [];\n',
      );
      await assert.rejects(loadProductionCheckModule(root, "src/one.mjs"), {
        message: "src/one.mjs must export kinds as a list of check kinds.",
      });
    });
  });

  test("refuses a source the entry did not load", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await write(root, "src/check.mjs", "export default [];\n");
      await write(root, "src/other.mjs", "export {};\n");
      const loaded: AutoMovieHostProduction.IChecks =
        await loadProductionCheckModule(root, "src/check.mjs");
      assert.throws(() => loaded.sources(path.join(root, "src", "other.mjs")), {
        message: `Verification source was not loaded by src/check.mjs: ${path.join("src", "other.mjs")}.`,
      });
    });
  });

  test("reads CommonJS targets from the default export and refuses one this process loaded before", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await write(
        root,
        "src/check.cjs",
        'exports.default = [{ id: require("./id.cjs").id, checks: [] }];\n',
      );
      await write(root, "src/id.cjs", 'exports.id = "lamp";\n');
      const loaded: AutoMovieHostProduction.IChecks =
        await loadProductionCheckModule(root, "src/check.cjs");
      assert.deepEqual(loaded.targets, [{ id: "lamp", checks: [] }]);
      assert.deepEqual(
        [...loaded.sources(undefined).keys()],
        [path.join("src", "check.cjs"), path.join("src", "id.cjs")],
      );
      // Node's CommonJS cache would hand back the first evaluation unmeasured.
      await assert.rejects(loadProductionCheckModule(root, "src/check.cjs"), {
        message: `Verification source could not be observed: ${path.join("src", "check.cjs")}. Run check in a fresh process.`,
      });
    });
  });

  test("refuses an entry whose default export is not a target list", async () => {
    await withProduction(async (root: string): Promise<void> => {
      for (const [file, text] of [
        ["src/none.mjs", "export const targets = [];\n"],
        ["src/object.mjs", "export default { targets: [] };\n"],
      ] as const) {
        await write(root, file, text);
        await assert.rejects(loadProductionCheckModule(root, file), {
          message: `${file} must default-export verification targets.`,
        });
      }
    });
  });
});

async function write(root: string, file: string, text: string): Promise<void> {
  const target: string = path.join(root, ...file.split("/"));
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, text);
}

async function withProduction(
  run: (root: string) => Promise<void>,
): Promise<void> {
  const root: string = await fs.realpath(
    await fs.mkdtemp(path.join(os.tmpdir(), "automovie-check-module-")),
  );
  try {
    await fs.writeFile(
      path.join(root, "package.json"),
      '{"name":"film","type":"module"}',
    );
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
