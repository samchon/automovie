import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieSequence } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { takeSequence } from "../test/takeSequence";
import type { IMotionTakeSelection } from "./IMotionTakeSelection";
import { replayMotionTake } from "./replayMotionTake";
import { resolveMotionTakeCut } from "./resolveMotionTakeCut";

function resolve(sequence: IAutoMovieSequence, selection: IMotionTakeSelection): ReturnType<typeof resolveMotionTakeCut> {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    return resolveMotionTakeCut(compiler, { declarations: [sequence], sequence: sequence.id }, selection);
  } finally {
    compiler.close();
  }
}

test("retains both sides of a cut and reads the selected layer after closing", (): void => {
  for (const side of ["before", "after"] as const) {
    const selected: ReturnType<typeof resolve> = resolve(takeSequence(), { outputSeconds: 2, side });
    assert(selected.success);
    const before: boolean = side === "before";
    assert.deepEqual(selected.value.anchor, {
      sequence: "film", entry: before ? 0 : 1, shot: before ? "A" : "B",
      outputSeconds: 2, sourceSeconds: before ? 2 : 0, side,
    });
    const replay: ReturnType<typeof replayMotionTake> = replayMotionTake(selected.value);
    assert(replay.success);
    assert.equal(replay.value.staged.sample.second, before ? 2 : 0);
    assert.equal(replay.value.motion, replay.value.staged.motion.digest);
    assert.ok(replay.value.motion.length > 0);
  }
  const longer: ReturnType<typeof resolve> = resolve(takeSequence(["A", "B"], 3), { outputSeconds: 1 });
  assert(longer.success);
  const shorter: ReturnType<typeof resolve> = resolve(takeSequence(["A", "B"], 2), { outputSeconds: 1 });
  assert(shorter.success);
  const longerReplay = replayMotionTake(longer.value);
  const shorterReplay = replayMotionTake(shorter.value);
  assert(longerReplay.success && shorterReplay.success);
  assert.notEqual(longerReplay.value.motion, shorterReplay.value.motion);
});

test("keeps a sound sequence when an unrelated invalid declaration sits beside it", (): void => {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const sequence: IAutoMovieSequence = takeSequence();
    const duplicate: IAutoMovieSequence = { ...takeSequence(["C"]), id: "other" };
    const result = resolveMotionTakeCut(
      compiler,
      { declarations: [duplicate, duplicate, sequence], sequence: sequence.id },
      { outputSeconds: 1 },
    );
    assert(result.success);
    assert.equal(result.value.anchor.shot, "A");
    assert.deepEqual(result.warnings?.map(({ kind }) => kind), ["duplicate"]);
  } finally {
    compiler.close();
  }
});

test("keeps an admitted timeline when the selected second lies outside it", (): void => {
  const result: ReturnType<typeof resolve> = resolve(takeSequence(), { outputSeconds: 5 });
  assert(!result.success);
  assert.equal(result.errors[0]?.domain, "compiler");
  assert.equal(result.value?.production.sequenceId, "film");
  assert.equal(result.value?.production.duration, 4);
});

test("refuses an unresolved shot and retiming that collapses a boundary", (): void => {
  const sequence: IAutoMovieSequence = takeSequence();
  const second = sequence.entries[1]!;
  assert(second.type === "play" && second.shot.type === "shot");
  for (const playbackRate of [Number.MAX_VALUE, Number.MIN_VALUE]) {
    const result: ReturnType<typeof resolve> = resolve({
      ...sequence, entries: [sequence.entries[0]!, { ...second, playbackRate }],
    }, { outputSeconds: 1 });
    assert(!result.success);
    assert.equal(result.value, null);
    assert.equal(result.errors[0]?.domain, "compiler");
  }
  for (const id of ["C", "toString", "constructor"]) {
    const refused: ReturnType<typeof resolve> = resolve({
      ...sequence,
      entries: [{ ...second, shot: { type: "reference", target: "shot", id } }],
    }, { outputSeconds: 1 });
    assert(!refused.success);
    assert.equal(refused.value, null);
    assert.equal(refused.errors[0]?.domain, "compiler");
  }
});
