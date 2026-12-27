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

test("reopens on the same cut and carries each preparation and selection finding once", (): void => {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const sequence = takeSequence(["A"]);
    const other = { ...takeSequence(["C"]), id: "other" };
    const calls: string[] = [];
    const opened = resolveMotionTakeCut({
      replace: (declarations) => {
        calls.push("replace");
        return compiler.replace(declarations);
      },
      film: {
        prepare: (id) => {
          calls.push("prepare");
          return compiler.film.prepare(id);
        },
        anchor: (selection, second, side) => {
          calls.push(`anchor ${second}`);
          const result = compiler.film.anchor(selection, second, side);
          if (result.success) return result;
          const warning = { ...result.errors[0]!, severity: "warning" as const, reason: "changed edit" };
          return { ...result, warnings: [warning] };
        },
      },
    }, { declarations: [other, other, sequence], sequence: sequence.id }, { outputSeconds: 3 }, "reopen");
    assert(opened.success);
    assert.equal(opened.value.anchor.outputSeconds, 2);
    assert.deepEqual(calls, ["replace", "prepare", "anchor 3", "anchor 2"]);
    assert.deepEqual(opened.warnings?.map(({ kind, severity }) => [kind, severity]), [
      ["duplicate", "error"], ["take", "warning"], ["take", "error"],
    ]);
    assert.equal(opened.warnings?.[1]?.reason, "changed edit");
  } finally {
    compiler.close();
  }
});

test("a refused replay keeps the preceding frame and layer warnings", (): void => {
  const selected = resolve(takeSequence(), { outputSeconds: 1 });
  assert(selected.success);
  const cut = selected.value;
  const frame = cut.production.present(3, "right");
  const layer = cut.production.layerStaged(cut.occurrence.entryId, 1);
  const missing = cut.production.staging("missing");
  assert(frame.success && layer.success && !missing.success);
  const warning = { ...missing.errors[0]!, severity: "warning" as const };
  for (const failedLayer of [true, false]) {
    const result = replayMotionTake({
      ...cut,
      production: {
        ...cut.production,
        present: () => ({ ...frame, warnings: [{ ...warning, reason: "frame" }] }),
        layerStaged: () => ({
          ...(failedLayer ? missing : layer), warnings: [{ ...warning, reason: "layer" }],
        }),
        staging: () => ({ ...missing, warnings: [{ ...warning, reason: "staging" }] }),
      },
    });
    assert(!result.success);
    assert.deepEqual(result.errors, missing.errors);
    assert.deepEqual(result.warnings?.map(({ reason }) => reason),
      failedLayer ? ["frame", "layer"] : ["frame", "layer", "staging"]);
  }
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
