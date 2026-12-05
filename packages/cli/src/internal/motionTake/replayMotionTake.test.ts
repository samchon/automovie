import type { IAutoMovieMotionTakeAnchor } from "@automovie/interface";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import type { AutoMovieCliMotionTake } from "../../motionTake/AutoMovieCliMotionTake";
import type { IAutoMovieCliMotionTakeSource } from "../../motionTake/IAutoMovieCliMotionTakeSource";
import { replayMotionTake } from "./replayMotionTake";

/*
 * The production's Motions is a stub: a performance ends at its input's
 * `end`, and a continuation keeps the source runtime, compiles a branch
 * ending at the suffix's `end` and starts it at the anchor.
 */
const MOTIONS: string = `
class AutoMovieMotionHumanPerformance {
  constructor(input) { this.name = "performance " + input.name; this.end = input.end; }
}
const AutoMovieMotionHumanContinuation = {
  compile: (input, sourceSeconds, retainedParts, suffix) => ({
    source: { name: "source " + input.name + " " + retainedParts, end: input.end },
    branch: { name: "branch " + input.name, end: suffix.end },
    branchStart: sourceSeconds,
  }),
};
module.exports = { AutoMovieMotionHumanPerformance, AutoMovieMotionHumanContinuation };
`;

const ANCHOR: IAutoMovieMotionTakeAnchor = {
  sequence: "film",
  entry: 1,
  shot: "B",
  outputSeconds: 3,
  sourceSeconds: 1,
  side: "after",
};

function source(props: { end?: number; duration?: number; branch?: object }): IAutoMovieCliMotionTakeSource {
  return {
    shots: [{ id: "A", duration: 9 }, { id: "B", duration: props.duration ?? 2 }],
    human: { B: { name: "hero", end: props.end ?? 2 } },
    ...(props.branch === undefined ? {} : { branch: props.branch }),
  } as unknown as IAutoMovieCliMotionTakeSource;
}

type Named = AutoMovieCliMotionTake.IPerformance & { name: string };

describe("replayMotionTake", () => {
  test("prepares one performance that every read of an original take uses", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const replay: AutoMovieCliMotionTake.IReplay = replayMotionTake(root, source({}), ANCHOR);
      assert.equal((replay.source as Named).name, "performance hero");
      assert.equal(replay.branch, undefined);
      assert.equal(replay.performanceAt(0), replay.source);
      assert.equal(replay.performanceAt(1.5, 2), replay.source);
    });
  });

  test("refuses a shot without a registered Human source, including an inherited name", async () => {
    await withProduction(async (root: string): Promise<void> => {
      for (const shot of ["C", "toString"])
        assert.throws(() => replayMotionTake(root, source({}), { ...ANCHOR, shot }), {
          message: `take-provider: no Human source registered for shot ${shot}`,
        });
    });
  });

  test("refuses a performance whose end differs from the authored shot", async () => {
    await withProduction(async (root: string): Promise<void> => {
      assert.throws(() => replayMotionTake(root, source({ end: 2.5 }), ANCHOR), {
        message: "take-anchor: Human and editorial durations differ for B",
      });
    });
  });

  test("continues a branch from its parent's input and picks the side by entry and source time", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const branch = { retainedParts: 3, suffix: { end: 4 } };
      const replay: AutoMovieCliMotionTake.IReplay = replayMotionTake(
        root,
        source({ duration: 4, branch }),
        ANCHOR,
        source({}),
      );
      assert.equal((replay.source as Named).name, "source hero 3");
      assert.equal((replay.branch as Named).name, "branch hero");
      assert.equal(replay.branchStart, 1);
      // Before the anchor's entry or the branch start, the original plays.
      assert.equal(replay.performanceAt(3, 0), replay.source);
      assert.equal(replay.performanceAt(0.5), replay.source);
      assert.equal(replay.performanceAt(1), replay.branch);
      assert.equal(replay.performanceAt(0, 2), replay.source);
      assert.equal(replay.performanceAt(1, 2), replay.branch);
    });
  });

  test("refuses a branch without its original or with durations that differ from either edit", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const branch = { retainedParts: 1, suffix: { end: 4 } };
      assert.throws(() => replayMotionTake(root, source({ branch }), ANCHOR), {
        message: "take-provenance: branch requires its original source",
      });
      for (const [child, parent] of [
        [source({ duration: 5, branch }), source({})],
        [source({ duration: 4, branch }), source({ duration: 3, end: 2 })],
      ] as const)
        assert.throws(() => replayMotionTake(root, child, ANCHOR, parent), {
          message: "take-anchor: Human and editorial durations differ for B",
        });
    });
  });
});

async function withProduction(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "automovie-take-replay-")));
  try {
    await fs.writeFile(path.join(root, "package.json"), '{"name":"film"}');
    const motions: string = path.join(root, "node_modules", "@automovie", "motions");
    await fs.mkdir(motions, { recursive: true });
    await fs.writeFile(path.join(motions, "package.json"), '{"name":"@automovie/motions","main":"index.js"}');
    await fs.writeFile(path.join(motions, "index.js"), MOTIONS);
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
