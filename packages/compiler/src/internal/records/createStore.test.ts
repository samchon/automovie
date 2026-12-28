import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlainContentOperations as Plain,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

test("only the first missing collection encodes empty ids and stores have exact byte budgets", async () => {
  const expected = Plain.digestPlainContent([]);
  const empty = Plain.encodePlainContent([]).bytes;
  using writes = vi.spyOn(DataView.prototype, "setFloat64");
  using slices = vi.spyOn(Uint8Array.prototype, "subarray");
  const powers = () => writes.mock.calls.filter(([, x]) => x === 30 || x === 28).length;
  const encodings = () => slices.mock.results.filter((result) =>
    result.type === "return" && result.value.length === empty.length &&
      empty.every((x, i) => result.value[i] === x)).length;

  // Calibrate the two intrinsic counters on the original operations.
  for (const exponent of [28, 30]) AutoMovieGeometryMath.pow(2, exponent);
  assert.ok(powers() >= 2);
  Plain.digestPlainContent([]);
  assert.equal(encodings(), 1);
  writes.mockClear();
  slices.mockClear();

  const { createStore } = await import("./createStore");
  const { createSharedStore } = await import("./createSharedStore");
  const { digestIds } = await import("./digestIds");
  const cold = [powers(), encodings()];
  for (const count of [0, 1, 2, 8, 16]) {
    for (let i = 0; i < count; ++i) {
      const shared = createSharedStore();
      assert.equal(shared.capacity, 268_435_456);
      assert.equal(createStore({ shared }).capacity, 1_073_741_824);
      shared.close();
    }
  }
  for (const capacity of [-1, 1.5, NaN]) {
    assert.throws(() => createStore({ capacity }), RangeError);
    assert.throws(() => createSharedStore({ capacity }), RangeError);
  }
  const unused = [powers(), encodings()];
  const { createDatabase } = await import("./createDatabase");
  const { sequence } = await import("../test/sequence");
  const { collectionKey } = await import("./inputs/collectionKey");
  const ordered = Plain.digestPlainContent(["b", "a"]);
  function checkSession(missing: boolean): void {
    const db = createDatabase();
    try {
      assert.ok(db.submit("", [sequence("b"), sequence("a")]).success);
      const { collections } = db.snapshot("")!;
      const present = collections.get(collectionKey("sequence"));
      assert.ok(present);
      assert.equal(digestIds(present), ordered);
      if (missing) {
        const absent = collections.get(collectionKey("model"));
        assert.equal(absent, undefined);
        assert.equal(digestIds(absent), expected);
        assert.equal(digestIds(absent), expected);
      }
      assert.equal(digestIds(present), ordered);
    } finally {
      db.close();
    }
  }
  for (const count of [0, 1, 2, 8, 16])
    for (let i = 0; i < count; ++i) checkSession(false);
  const nonempty = encodings();
  const demanded: number[] = [];
  for (const count of [1, 2, 8, 16]) {
    for (let i = 0; i < count; ++i) checkSession(true);
    demanded.push(encodings());
  }
  assert.deepEqual({ cold, unused, nonempty, demanded }, {
    cold: [0, 0], unused: [0, 0], nonempty: 0, demanded: [1, 1, 1, 1],
  });
});
