import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieMotionTakeAnchor, IAutoMovieSequence } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { takeSequence } from "../test/takeSequence";
import { describeMotionTakeSubjects } from "./describeMotionTakeSubjects";
import { replayMotionTake } from "./replayMotionTake";
import { resolveMotionTakeCut } from "./resolveMotionTakeCut";

function openReplay(
  sequence: IAutoMovieSequence,
  outputSeconds: number,
  side?: IAutoMovieMotionTakeAnchor["side"],
) {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const selected = resolveMotionTakeCut(
      compiler,
      { declarations: [sequence], sequence: sequence.id },
      { outputSeconds, ...(side === undefined ? {} : { side }) },
    );
    assert(selected.success);
    const replay = replayMotionTake(selected.value);
    assert(replay.success);
    return replay.value;
  } finally {
    compiler.close();
  }
}

describe("describeMotionTakeSubjects", (): void => {
  test("describes bodies and camera at the replayed anchor", (): void => {
    const replay = openReplay(takeSequence(["A", "B"], 2), 1);
    const described = describeMotionTakeSubjects(replay.anchor, replay);
    assert.ok("bodies" in described);
    assert.ok(!("errors" in described.camera));
  });

  test("falls back to the replayed entry when a saved anchor points past a shortened edit", (): void => {
    // Saved anchor pointed at entry 1 (3 s) of a two-shot sequence.
    const staleAnchor: IAutoMovieMotionTakeAnchor = {
      sequence: "film",
      entry: 1,
      shot: "B",
      outputSeconds: 3,
      sourceSeconds: 1,
      side: "after",
    };
    // The edit was shortened to a single two-second shot, so replay falls back to entry 0 at 2 s.
    const shortened: IAutoMovieSequence = takeSequence(["A"], 2);
    const replay = openReplay(shortened, 2, "before");
    assert.equal(replay.anchor.entry, 0);
    assert.equal(replay.entryId, "play-0");

    // Passing either the replayed anchor or the stale saved anchor must succeed without throwing.
    const fromReplayed = describeMotionTakeSubjects(replay.anchor, replay);
    const fromStale = describeMotionTakeSubjects(staleAnchor, replay);
    assert.ok(!("errors" in fromReplayed.camera));
    assert.deepEqual(fromStale, fromReplayed);
  });
});
