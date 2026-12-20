import type { IMotionTakeSourceRecord } from "./IMotionTakeSourceRecord";
import type { IAutoMovieMotionTake } from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { readMotionTakeSource } from "./readMotionTakeSource";

/** The cli package's own esbuild, linked into each temporary production. */
const ESBUILD: string = path.resolve(
  __dirname,
  "../../../node_modules/esbuild",
);

/*
 * The source counts its evaluations on `globalThis`, so a case can tell a
 * refusal before import from one after it.
 */
const SOURCE: string = `
const sway = () => 1;
globalThis.automovieTakeImports = (globalThis.automovieTakeImports ?? 0) + 1;
export function createMotionTakeSource() {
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

describe("readMotionTakeSource", () => {
  test("measures the source graph, installed identities and assets, then imports the fixed export", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const read: IMotionTakeSourceRecord = await readMotionTakeSource(
        root,
        "src/take.mjs",
      );
      assert.equal(globalThis.automovieTakeImports, 1);
      assert.deepEqual(read.provenance, {
        files: [
          { path: "media/cue.json", sha256: sha256("{}") },
          { path: "src/take.mjs", sha256: sha256(SOURCE) },
          { path: "tsconfig.json", sha256: sha256("{}") },
        ],
        providers: [
          { id: "npm:@automovie/compiler", version: "1.0.0" },
          { id: "npm:@automovie/motions", version: "1.1.0" },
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

  test("adds the lockfile identity of the production's workspace", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await fs.writeFile(
        path.join(root, "pnpm-workspace.yaml"),
        "packages: []\n",
      );
      await fs.writeFile(
        path.join(root, "pnpm-lock.yaml"),
        "lockfileVersion: '9.0'\n",
      );
      const read: IMotionTakeSourceRecord = await readMotionTakeSource(
        root,
        "src/take.mjs",
      );
      assert.deepEqual(
        read.provenance.providers.filter(({ id }) => id.startsWith("install:")),
        [
          {
            id: "install:pnpm-lock",
            version: sha256("lockfileVersion: '9.0'\n"),
          },
        ],
      );
    });
  });

  test("admits its own saved provenance and refuses a changed file before importing it", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const first: IMotionTakeSourceRecord = await readMotionTakeSource(
        root,
        "src/take.mjs",
      );
      const saved: Pick<IAutoMovieMotionTake, "source" | "provenance"> = save(
        "src/take.mjs",
        first,
      );
      await readMotionTakeSource(root, "src/take.mjs", saved);

      await fs.writeFile(
        path.join(root, "tsconfig.json"),
        '{"compilerOptions":{}}',
      );
      const imports: number | undefined = globalThis.automovieTakeImports;
      await assert.rejects(readMotionTakeSource(root, "src/take.mjs", saved), {
        message:
          "take-provenance: files[tsconfig.json].sha256 changed since save",
      });
      assert.equal(globalThis.automovieTakeImports, imports);
    });
  });

  test("refuses a saved take whose source, export or installed versions differ", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const first: IMotionTakeSourceRecord = await readMotionTakeSource(
        root,
        "src/take.mjs",
      );
      await assert.rejects(
        readMotionTakeSource(
          root,
          "src/other.mjs",
          save("src/take.mjs", first),
        ),
        {
          message:
            "take-provenance: independently selected source differs from the saved source",
        },
      );
      const saved: Pick<IAutoMovieMotionTake, "source" | "provenance"> = save(
        "src/take.mjs",
        first,
      );
      saved.source.export = "createOther";
      await assert.rejects(readMotionTakeSource(root, "src/take.mjs", saved), {
        message:
          "take-provenance: independently selected source differs from the saved source",
      });
      const older: IMotionTakeSourceRecord = {
        ...first,
        provenance: {
          ...first.provenance,
          providers: first.provenance.providers.map((provider) =>
            provider.id === "npm:@automovie/motions"
              ? { ...provider, version: "1.0.0" }
              : provider,
          ),
        },
      };
      await assert.rejects(
        readMotionTakeSource(root, "src/take.mjs", save("src/take.mjs", older)),
        {
          message:
            "take-provenance: installed dependency versions or lockfile changed since save",
        },
      );
    });
  });

  test("refuses a source changed after this process loaded it", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await readMotionTakeSource(root, "src/take.mjs");
      await fs.writeFile(path.join(root, "src", "take.mjs"), SOURCE + "\n");
      await assert.rejects(readMotionTakeSource(root, "src/take.mjs"), {
        message:
          "take-provenance: source changed in this process at src/take.mjs; reopen in a fresh process",
      });
    });
  });

  test("refuses a source without the fixed export", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await fs.writeFile(
        path.join(root, "src", "other.mjs"),
        "export const nothing = 1;\n",
      );
      await assert.rejects(readMotionTakeSource(root, "src/other.mjs"), {
        message:
          "Motion take source src/other.mjs must export createMotionTakeSource()",
      });
    });
  });
});

/** The part of a saved take the read verifies: its selected source and provenance. */
function save(
  module: string,
  read: IMotionTakeSourceRecord,
): Pick<IAutoMovieMotionTake, "source" | "provenance"> {
  return {
    source: { module, export: "createMotionTakeSource" },
    provenance: read.provenance,
  };
}

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

async function withProduction(
  run: (root: string) => Promise<void>,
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
    for (const [name, version] of [
      ["@automovie/compiler", "1.0.0"],
      ["@automovie/motions", "1.1.0"],
    ] as const) {
      const folder: string = path.join(
        root,
        "node_modules",
        ...name.split("/"),
      );
      await fs.mkdir(folder, { recursive: true });
      await fs.writeFile(
        path.join(folder, "package.json"),
        JSON.stringify({ name, version }),
      );
    }
    await fs.symlink(
      await fs.realpath(ESBUILD),
      path.join(root, "node_modules", "esbuild"),
      "junction",
    );
    await run(root);
  } finally {
    globalThis.automovieTakeImports = undefined;
    await fs.rm(root, { recursive: true, force: true });
  }
}
