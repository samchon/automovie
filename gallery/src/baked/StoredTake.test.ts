import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { computeStagedTake } from "../takes/package/computeStagedTake";
import type { IStagedTake } from "../takes/structures/IStagedTake";
import { StoredTake } from "./StoredTake";

describe("StoredTake", (): void => {
  test("a take is read as it was written", (): void => {
    const take: IStagedTake = still();
    const stored = StoredTake.encode(take, "one");
    assert(stored.success);
    const loaded = StoredTake.decode(stored.value, "one");
    assert(loaded.success);
    assert.deepEqual(loaded.value, take);
  });

  test("bytes of another program, cut bytes and no bytes are refused", (): void => {
    const stored = StoredTake.encode(still(), "one");
    assert(stored.success);
    assert(!StoredTake.decode(stored.value, "two").success);
    assert(!StoredTake.decode(stored.value.subarray(0, stored.value.length - 1), "one").success);
    assert(!StoredTake.decode(new Uint8Array(), "one").success);
  });
});

/** A second of the bare floor with an act that nobody can stage, so every field of a take is filled. */
function still(): IStagedTake {
  const result = computeStagedTake("still", {
    type: "composition", expects: [],
    composition: { performers: [], objects: [], seconds: 1, acts: [{ id: "flies", name: "AutoMovieMotionReach.fly", bodies: ["ground"], props: {} }] },
  });
  assert(result.success);
  assert.deepEqual(result.value.omitted, ["flies"]);
  assert.equal(result.value.verdict.outcome, "failed");
  return result.value;
}
