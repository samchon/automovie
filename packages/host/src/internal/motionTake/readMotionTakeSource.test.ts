import type { IAutoMovieMotionTake } from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import fsPromises from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import type { AutoMovieHostMotionTake } from "../../motionTake/AutoMovieHostMotionTake";
import type { IMotionTakeDigests } from "./IMotionTakeDigests";
import type { IMotionTakeSourceRecord } from "./IMotionTakeSourceRecord";
import { createMotionTakeDigests } from "./createMotionTakeDigests";
import { readMotionTakeSource } from "./readMotionTakeSource";

/** The cli package's own esbuild, linked into each temporary production. */
const ESBUILD: string = path.resolve(
  __dirname,
  "../../../node_modules/esbuild",
);

/** The source counts its evaluations on `globalThis`. */
const SOURCE: string = `
import "@someone/dragon-motions";
const sway = () => 1;
globalThis.automovieTakeImports = (globalThis.automovieTakeImports ?? 0) + 1;
export default function () {
  return {
    assets: ["media/cue.json"],
    bindings: [{ id: "motions:sway", version: "2.0.0", value: sway }],
    seeds: [{ id: "crowd", value: "7" }, { id: "human:shot1", value: "11" }],
    declarations: [], sequence: "film",
  };
}
`;

declare global {
  // eslint-disable-next-line no-var
  var automovieTakeImports: number | undefined;
}

/** The record of a process that loaded no source yet. */
const nothing = (): AutoMovieHostMotionTake.ILoaded => ({
  files: new Map(),
  installs: new Map(),
});

/** The reasons of every changed input, in the order they are told. */
function reasons({ changes }: IMotionTakeSourceRecord): string[] {
  return changes.map(({ reason }): string => reason);
}

describe("readMotionTakeSource", () => {
  test("Digest each take asset once and group recorded importers by package", async () => {
    await withProduction(async (root, loaded) => {
      const cue = path.join(root, "media", "cue.json");
      const digests = createMotionTakeDigests();
      const seen: string[] = [];
      const read = () => readMotionTakeSource(root, "src/take.mjs", loaded, undefined, {
        ...digests,
        file: async (file) => {
          if (file === cue) seen.push(file);
          return digests.file(file);
        },
      });
      const first = await read();
      await fs.writeFile(cue, "new");
      const second = await read();
      assert.notDeepEqual(first.provenance.files, second.provenance.files);
      assert.deepEqual(seen, [cue, cue]);
      await fs.unlink(cue);
      await assert.rejects(read());
    });
  });

  test("measures the source graph, installed identities and assets, then imports the default export", async () => {
    await withProduction(async (root, loaded): Promise<void> => {
      const read: IMotionTakeSourceRecord = await readMotionTakeSource(
        root,
        "src/take.mjs",
        loaded,
      );
      assert.equal(globalThis.automovieTakeImports, 1);
      assert.deepEqual(read.source, {
        module: "src/take.mjs",
        export: "default",
      });
      assert.deepEqual(read.provenance, {
        files: [
          { path: "media/cue.json", sha256: sha256("{}") },
          { path: "src/take.mjs", sha256: sha256(SOURCE) },
          { path: "tsconfig.json", sha256: sha256("{}") },
        ],
        providers: [
          { id: "npm:@someone/dragon-motions", version: identity(DRAGON) },
          { id: "npm:@someone/wings", version: identity(WINGS) },
          { id: "motions:sway", version: "2.0.0" },
        ],
        seeds: [
          { id: "crowd", value: "7" },
          { id: "human:shot1", value: "11" },
        ],
      });
      assert.deepEqual(
        read.recipe.bindings.map(({ id }) => id),
        ["motions:sway"],
      );
    });
  });

  test("opens a take recorded by versions and lockfile, and keeps its form", async () => {
    await withProduction(async (root, loaded): Promise<void> => {
      await fs.writeFile(
        path.join(root, "pnpm-workspace.yaml"),
        "packages: []\n",
      );
      await fs.writeFile(path.join(root, "pnpm-lock.yaml"), "a\n");
      const first: IMotionTakeSourceRecord = await readMotionTakeSource(
        root,
        "src/take.mjs",
        loaded,
      );
      const providers: IAutoMovieMotionTake["provenance"]["providers"] = [
        { id: "npm:@someone/wings", version: "1.1.0" },
        { id: "npm:@someone/dragon-motions", version: "1.0.0" },
        { id: "install:pnpm-lock", version: sha256("a\n") },
        { id: "motions:sway", version: "2.0.0" },
      ];
      const saved: Pick<IAutoMovieMotionTake, "source" | "provenance"> = {
        source: first.source,
        provenance: { ...first.provenance, providers },
      };
      assert.deepEqual(
        (await readMotionTakeSource(root, "src/take.mjs", loaded, saved)).provenance
          .providers,
        providers,
      );

      await fs.writeFile(path.join(root, "pnpm-lock.yaml"), "b\n");
      const reopened: IMotionTakeSourceRecord = await readMotionTakeSource(
        root,
        "src/take.mjs",
        loaded,
        saved,
      );
      assert.deepEqual(reasons(reopened), [
        `take-provenance: provenance.providers[install:pnpm-lock].version changed since save from ${sha256("a\n")} to ${sha256("b\n")}`,
      ]);
      assert.equal(reopened.recipe.sequence, "film");
    });
  });

  test("admits its own saved provenance and names a changed file beside the rebuilt source", async () => {
    await withProduction(async (root, loaded): Promise<void> => {
      const first: IMotionTakeSourceRecord = await readMotionTakeSource(
        root,
        "src/take.mjs",
        loaded,
      );
      assert.deepEqual(
        reasons(await readMotionTakeSource(root, "src/take.mjs", loaded, first)),
        [],
      );

      const edited: string = '{"compilerOptions":{}}';
      await fs.writeFile(path.join(root, "tsconfig.json"), edited);
      const reopened: IMotionTakeSourceRecord = await readMotionTakeSource(
        root,
        "src/take.mjs",
        loaded,
        first,
      );
      assert.deepEqual(reasons(reopened), [
        "take-provenance: source changed in this process at tsconfig.json; reopen in a fresh process",
        `take-provenance: provenance.files[tsconfig.json].sha256 changed since save from ${sha256("{}")} to ${sha256(edited)}`,
      ]);
      assert.equal(
        reopened.provenance.files.find(({ path }) => path === "tsconfig.json")
          ?.sha256,
        sha256(edited),
      );
    });
  });

  test("names another source and other installed bytes, and refuses an export that is gone", async () => {
    await withProduction(async (root, loaded): Promise<void> => {
      const first: IMotionTakeSourceRecord = await readMotionTakeSource(
        root,
        "src/take.mjs",
        loaded,
      );
      await fs.writeFile(path.join(root, "src", "other.mjs"), SOURCE);
      const other: IMotionTakeSourceRecord = await readMotionTakeSource(
        root,
        "src/other.mjs",
        loaded,
        first,
      );
      assert.equal(other.source.module, "src/other.mjs");
      assert.deepEqual(reasons(other), [
        "take-provenance: source.module changed since save from src/take.mjs to src/other.mjs",
        `take-provenance: provenance.files[src/take.mjs].sha256 changed since save from ${sha256(SOURCE)} to absent`,
        `take-provenance: provenance.files[src/other.mjs].sha256 changed since save from absent to ${sha256(SOURCE)}`,
      ]);
      await assert.rejects(
        readMotionTakeSource(root, "src/take.mjs", loaded, {
          ...first,
          source: { ...first.source, export: "createOther" },
        }),
        {
          message:
            "Motion take source src/take.mjs must export the function createOther its saved take names",
        },
      );

      // The same version of a package the take reaches only through another.
      const wings: IPackage = {
        ...WINGS,
        "index.js": WINGS["index.js"].replace("1", "2"),
      };
      await install(root, wings);
      assert.deepEqual(
        reasons(await readMotionTakeSource(root, "src/take.mjs", loaded, first)),
        [
          "take-provenance: installed dependency changed in this process at npm:@someone/wings; reopen in a fresh process",
          `take-provenance: provenance.providers[npm:@someone/wings].version changed since save from ${identity(WINGS)} to ${identity(wings)}`,
        ],
      );
    });
  });

  test("walks each installed package once for a branch and its original", async () => {
    await withProduction(async (root, loaded): Promise<void> => {
      await fs.writeFile(path.join(root, "src", "original.mjs"), SOURCE);
      const list = vi.spyOn(fsPromises, "readdir");
      syncBuiltinESMExports();
      /** Read both sources of one command, and count the listings of each package. */
      async function readBoth(): Promise<readonly [string[], number[]]> {
        list.mockClear();
        const digests: IMotionTakeDigests = createMotionTakeDigests();
        const records: IMotionTakeSourceRecord[] = [];
        for (const module of ["src/take.mjs", "src/original.mjs"])
          records.push(await readMotionTakeSource(root, module, nothing(), undefined, digests));
        const [branch, original] = records.map(({ provenance }): string[] =>
          provenance.providers.map(({ version }): string => version));
        assert.deepEqual(branch, original);
        return [branch!, ["dragon-motions", "wings"].map((name): number =>
          list.mock.calls.filter(([folder]): boolean =>
            path.resolve(String(folder)) === path.join(root, "node_modules", "@someone", name)).length)];
      }
      try {
        const [before, walks] = await readBoth();
        assert.deepEqual(before, [identity(DRAGON), identity(WINGS), "2.0.0"]);
        assert.deepEqual(walks, [1, 1]);
        // The next command measures anew, so it sees other bytes of one version.
        const wings: IPackage = { ...WINGS, "index.js": "module.exports = 2;\n" };
        await install(root, wings);
        const [after, again] = await readBoth();
        assert.deepEqual(after, [identity(DRAGON), identity(wings), "2.0.0"]);
        assert.deepEqual(again, [1, 1]);
      } finally {
        list.mockRestore();
        syncBuiltinESMExports();
      }
      assert.equal(loaded.files.size, 0);
    });
  });

  test("refuses to record a source changed after this process loaded it", async () => {
    await withProduction(async (root, loaded): Promise<void> => {
      await readMotionTakeSource(root, "src/take.mjs", loaded);
      await fs.writeFile(path.join(root, "src", "take.mjs"), SOURCE + "\n");
      await assert.rejects(readMotionTakeSource(root, "src/take.mjs", loaded), {
        message:
          "take-provenance: source changed in this process at src/take.mjs; reopen in a fresh process",
      });
    });
  });

  test("judges a take only by the record of loads that it is given", async () => {
    await withProduction(async (root, loaded): Promise<void> => {
      const other: AutoMovieHostMotionTake.ILoaded = nothing();
      await readMotionTakeSource(root, "src/take.mjs", loaded);
      assert.deepEqual([other.files.size, other.installs.size], [0, 0]);

      const edited: string = '{"compilerOptions":{}}';
      const wings: IPackage = {
        ...WINGS,
        "index.js": WINGS["index.js"].replace("1", "2"),
      };
      await fs.writeFile(path.join(root, "tsconfig.json"), edited);
      await install(root, wings);
      const apart: IMotionTakeSourceRecord = await readMotionTakeSource(
        root,
        "src/take.mjs",
        other,
      );
      assert.deepEqual(reasons(apart), []);
      assert.equal(other.files.get(path.join(root, "tsconfig.json")), sha256(edited));
      assert.equal(loaded.files.get(path.join(root, "tsconfig.json")), sha256("{}"));

      // A take that shares the first record is still judged by what was loaded first.
      await assert.rejects(readMotionTakeSource(root, "src/take.mjs", loaded), {
        message:
          "take-provenance: source changed in this process at tsconfig.json; reopen in a fresh process",
      });
      await fs.writeFile(path.join(root, "tsconfig.json"), "{}");
      await assert.rejects(readMotionTakeSource(root, "src/take.mjs", loaded), {
        message:
          "take-provenance: installed dependency changed in this process at npm:@someone/wings; reopen in a fresh process",
      });
    });
  });

  test("refuses a source that exports no function", async () => {
    await withProduction(async (root, loaded): Promise<void> => {
      await fs.writeFile(
        path.join(root, "src", "other.mjs"),
        "export const nothing = 1;\n",
      );
      await assert.rejects(readMotionTakeSource(root, "src/other.mjs", loaded), {
        message:
          "Motion take source src/other.mjs must default-export the function that builds its take",
      });
    });
  });
});

/** The two files of an installed fixture package. */
interface IPackage {
  "index.js": string;
  "package.json": string;
}

const DRAGON: IPackage = {
  "index.js": 'exports.fly = require("@someone/wings");\n',
  "package.json":
    '{"name":"@someone/dragon-motions","version":"1.0.0","dependencies":{"@someone/wings":"1.1.0"}}',
};
const WINGS: IPackage = {
  "index.js": "module.exports = 1;\n",
  "package.json": '{"name":"@someone/wings","version":"1.1.0"}',
};

/** The identity a take records of a package: its version and its files. */
function identity(pack: IPackage): string {
  const { version } = JSON.parse(pack["package.json"]) as { version: string };
  return `${version} sha256:${sha256(
    JSON.stringify(
      Object.entries(pack).map(([file, text]): string[] => [
        file,
        sha256(text),
      ]),
    ),
  )}`;
}

async function install(root: string, pack: IPackage): Promise<void> {
  const { name } = JSON.parse(pack["package.json"]) as { name: string };
  const folder: string = path.join(root, "node_modules", ...name.split("/"));
  await fs.mkdir(folder, { recursive: true });
  for (const [file, text] of Object.entries(pack))
    await fs.writeFile(path.join(folder, file), text);
}

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

async function withProduction(
  run: (root: string, loaded: AutoMovieHostMotionTake.ILoaded) => Promise<void>,
): Promise<void> {
  const root: string = await fs.realpath(
    await fs.mkdtemp(path.join(os.tmpdir(), "automovie-take-source-")),
  );
  globalThis.automovieTakeImports = undefined;
  try {
    await fs.writeFile(
      path.join(root, "package.json"),
      '{"name":"film","type":"module"}',
    );
    await fs.writeFile(path.join(root, "tsconfig.json"), "{}");
    await fs.mkdir(path.join(root, "src"));
    await fs.writeFile(path.join(root, "src", "take.mjs"), SOURCE);
    await fs.mkdir(path.join(root, "media"));
    await fs.writeFile(path.join(root, "media", "cue.json"), "{}");
    await install(root, DRAGON);
    await install(root, WINGS);
    await fs.symlink(
      await fs.realpath(ESBUILD),
      path.join(root, "node_modules", "esbuild"),
      "junction",
    );
    await run(root, nothing());
  } finally {
    globalThis.automovieTakeImports = undefined;
    await fs.rm(root, { recursive: true, force: true });
  }
}
