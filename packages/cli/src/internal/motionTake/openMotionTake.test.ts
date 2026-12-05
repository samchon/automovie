import type { IAutoMovieMotionTake } from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import type { AutoMovieCliMotionTake } from "../../motionTake/AutoMovieCliMotionTake";
import { openMotionTake } from "./openMotionTake";

/** The cli package's own esbuild, linked into each temporary production. */
const ESBUILD: string = path.resolve(__dirname, "../../../node_modules/esbuild");

/*
 * The production's Motions is a stub: a performance ends at its input's
 * `end`, and a continuation compiles a branch ending at the suffix's `end`
 * that starts at the anchor.
 */
const MOTIONS: string = `
class AutoMovieMotionHumanPerformance {
  constructor(input) { this.end = input.end; this.kind = "original"; }
}
const AutoMovieMotionHumanContinuation = {
  compile: (input, sourceSeconds, retainedParts, suffix) => ({
    source: { end: input.end, kind: "retained " + retainedParts },
    branch: { end: suffix.end, kind: "branch" },
    branchStart: sourceSeconds,
  }),
};
module.exports = { AutoMovieMotionHumanPerformance, AutoMovieMotionHumanContinuation };
`;

/**
 * A take source: shot A plays two seconds, then the Human shot B. A branch
 * names its original artifact and source and continues B with a suffix.
 */
function takeSource(take: string, branch?: { artifact: string; source: string }): string {
  const shot = (id: string) => ({
    id,
    name: null,
    scene: "kitchen",
    camera: "main",
    cameraMotion: null,
    performances: [],
    objectMotions: [],
    duration: 2,
    events: [],
  });
  const entry = (id: string) => ({ shot: id, trim: null, playbackRate: 1, transition: null });
  const recipe = {
    production: "rain",
    take,
    edit: {
      sequence: { id: "film", name: "Film" },
      fps: 24,
      entries: [entry("A"), entry("B")],
      requiredEvents: [],
      pacing: "Even.",
      continuity: "Kept.",
    },
    shots: [shot("A"), shot("B")],
    assets: [],
    bindings: [],
    seeds: [],
    human: { B: { seed: "7", performers: [], end: 2 } },
    ...(branch === undefined ? {} : { branch: { ...branch, retainedParts: 1, suffix: { end: 2 } } }),
  };
  return `export function createMotionTakeSource() { return ${JSON.stringify(recipe)}; }\n`;
}

const ANCHOR = { sequence: "film", entry: 1, shot: "B", outputSeconds: 3, sourceSeconds: 1, side: "after" };

describe("openMotionTake", () => {
  test("saves a take at the selected instant, then reopens the same take", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const saved: AutoMovieCliMotionTake.IOpenResult = await openMotionTake({
        root,
        source: "src/take.mjs",
        artifact: "takes/take.json",
        create: { mode: "save", outputSeconds: 3 },
      });
      assert.deepEqual(saved.take.anchor, ANCHOR);
      assert.deepEqual(saved.take.source, { module: "src/take.mjs", export: "createMotionTakeSource" });
      assert.deepEqual(saved.take.provenance.seeds, [{ id: "human:B", value: "7" }]);
      assert.equal(saved.take.parent, undefined);
      assert.deepEqual(JSON.parse(await fs.readFile(path.join(root, "takes", "take.json"), "utf8")), saved.take);
      assert.equal((saved.replay.source as unknown as { kind: string }).kind, "original");

      const reopened: AutoMovieCliMotionTake.IOpenResult = await openMotionTake({
        root,
        source: "src/take.mjs",
        artifact: "takes/take.json",
      });
      assert.deepEqual(reopened.take, saved.take);
    });
  });

  test("refuses to publish over an existing artifact", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const props = { root, source: "src/take.mjs", artifact: "takes/take.json" };
      await openMotionTake({ ...props, create: { mode: "save", outputSeconds: 3 } });
      await assert.rejects(openMotionTake({ ...props, create: { mode: "save", outputSeconds: 3.5 } }), { code: "EEXIST" });
      assert.equal(JSON.parse(await fs.readFile(path.join(root, "takes", "take.json"), "utf8")).anchor.outputSeconds, 3);
    });
  });

  test("branches a saved original at its anchor and records the original as parent", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await openMotionTake({
        root,
        source: "src/take.mjs",
        artifact: "takes/take.json",
        create: { mode: "save", outputSeconds: 3 },
      });
      const original: string = await fs.readFile(path.join(root, "takes", "take.json"), "utf8");
      const branched: AutoMovieCliMotionTake.IOpenResult = await openMotionTake({
        root,
        source: "src/branch.mjs",
        artifact: "takes/branch.json",
        create: { mode: "branch" },
      });
      assert.deepEqual(branched.take.anchor, ANCHOR);
      assert.deepEqual(branched.take.parent, {
        path: "takes/take.json",
        sha256: createHash("sha256").update(original).digest("hex"),
      });
      assert.equal(branched.replay.branchStart, 1);
      assert.equal((branched.replay.branch as unknown as { kind: string }).kind, "branch");

      const reopened: IAutoMovieMotionTake = (
        await openMotionTake({ root, source: "src/branch.mjs", artifact: "takes/branch.json" })
      ).take;
      assert.deepEqual(reopened, branched.take);
      // A branch is never the original of another branch.
      await fs.writeFile(
        path.join(root, "src", "twig.mjs"),
        takeSource("take-3", { artifact: "takes/branch.json", source: "src/branch.mjs" }),
      );
      await assert.rejects(
        openMotionTake({ root, source: "src/twig.mjs", artifact: "takes/twig.json", create: { mode: "branch" } }),
        { message: "take-provenance: branch the saved original take" },
      );
    });
  });

  test("refuses a creation mode that does not match the selected source", async () => {
    await withProduction(async (root: string): Promise<void> => {
      for (const [source, create] of [
        ["src/take.mjs", { mode: "branch" }],
        ["src/branch.mjs", { mode: "save", outputSeconds: 3 }],
      ] as const)
        await assert.rejects(openMotionTake({ root, source, artifact: "takes/take.json", create }), {
          message: "take-provenance: select the matching original or branch source module",
        });
    });
  });

  test("refuses a branch that keeps the original take's name", async () => {
    await withProduction(async (root: string): Promise<void> => {
      await openMotionTake({
        root,
        source: "src/take.mjs",
        artifact: "takes/take.json",
        create: { mode: "save", outputSeconds: 3 },
      });
      await fs.writeFile(
        path.join(root, "src", "same.mjs"),
        takeSource("take-1", { artifact: "takes/take.json", source: "src/take.mjs" }),
      );
      await assert.rejects(
        openMotionTake({ root, source: "src/same.mjs", artifact: "takes/same.json", create: { mode: "branch" } }),
        { message: "take-provenance: branch requires a distinct take in the original production" },
      );
    });
  });
});

async function withProduction(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "automovie-take-open-")));
  try {
    await fs.writeFile(path.join(root, "package.json"), '{"name":"film","type":"module"}');
    await fs.writeFile(path.join(root, "tsconfig.json"), "{}");
    await fs.mkdir(path.join(root, "src"));
    await fs.mkdir(path.join(root, "takes"));
    await fs.writeFile(path.join(root, "src", "take.mjs"), takeSource("take-1"));
    await fs.writeFile(
      path.join(root, "src", "branch.mjs"),
      takeSource("take-2", { artifact: "takes/take.json", source: "src/take.mjs" }),
    );
    for (const [name, index] of [
      ["@automovie/engine", "module.exports = {};"],
      ["@automovie/motions", MOTIONS],
    ] as const) {
      const folder: string = path.join(root, "node_modules", ...name.split("/"));
      await fs.mkdir(folder, { recursive: true });
      await fs.writeFile(path.join(folder, "package.json"), JSON.stringify({ name, version: "1.0.0", main: "index.js" }));
      await fs.writeFile(path.join(folder, "index.js"), index);
    }
    await fs.symlink(await fs.realpath(ESBUILD), path.join(root, "node_modules", "esbuild"), "junction");
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
