import assert from "node:assert/strict";
import { test } from "vitest";

import { lastStepIn } from "./lastStepIn.ts";

test("the watcher reads complete steps across every byte boundary including a partial final character", () => {
  const prior = { file: "a", name: "loading", at: 1 };
  const active = { file: "a", name: "turn 90°", id: "a1", at: 2 };
  const other = { ...active, file: "b", at: 3 };
  const complete = Buffer.from(
    [prior, active, other].map((step) => JSON.stringify(step) + "\n").join(""),
  );
  const bytes = Buffer.concat([
    complete,
    Buffer.from('{"file":"a","name":"90°').subarray(0, -1),
  ]);
  for (let i = 0; i <= bytes.length; ++i) {
    const blocks = [bytes.subarray(i), bytes.subarray(0, i)];
    assert.deepEqual(lastStepIn("a", blocks), active);
    assert.deepEqual(lastStepIn("b", blocks), other);
    assert.equal(lastStepIn("missing", blocks), undefined);
  }
  assert.deepEqual(
    lastStepIn("a", [Buffer.from(JSON.stringify(prior) + "\n")]),
    prior,
  );
  assert.equal(lastStepIn("a", [Buffer.from(JSON.stringify(prior))]), undefined);
});

test("the watcher needs only the last block for the current file however many earlier steps there are", () => {
  for (const count of [64, 128]) {
    let reads = 0;
    function* blocks(): Generator<Buffer> {
      for (let at = count; at > 0; --at) {
        ++reads;
        yield Buffer.from("\n" + JSON.stringify({ file: "a", name: "test", at }) + "\n");
      }
    }
    assert.equal(lastStepIn("a", blocks())?.at, count);
    assert.equal(reads, 1);
  }
});
