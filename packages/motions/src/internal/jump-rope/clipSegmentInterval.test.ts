import { clipSegmentInterval } from "./clipSegmentInterval";

import { assert, test } from "../../../../../test/src/support/unit";

test("returns the parameter span of a segment inside a closed slab", () => {
  // From 0 to 10 through [2, 5]: u = 0.2 to 0.5, either direction.
  assert.deepEqual(clipSegmentInterval(0, 10, 2, 5), [0.2, 0.5]);
  assert.deepEqual(clipSegmentInterval(10, 0, 2, 5), [0.5, 0.8]);
});

test("clamps the span to the segment's own [0, 1]", () => {
  // Entering before the start and leaving after the end.
  assert.deepEqual(clipSegmentInterval(3, 4, 2, 5), [0, 1]);
  assert.deepEqual(clipSegmentInterval(1, 3, 2, 5), [0.5, 1]);
  assert.deepEqual(clipSegmentInterval(6, 4, 2, 5), [0.5, 1]);
});

test("keeps a segment that only touches a slab face", () => {
  assert.deepEqual(clipSegmentInterval(0, 2, 2, 5), [1, 1]);
  assert.deepEqual(clipSegmentInterval(5, 8, 2, 5), [0, 0]);
});

test("refuses a segment wholly outside the slab", () => {
  assert.equal(clipSegmentInterval(6, 8, 2, 5), null);
  assert.equal(clipSegmentInterval(0, 1.5, 2, 5), null);
});

test("keeps or refuses a segment parallel to the slab by its coordinate", () => {
  assert.deepEqual(clipSegmentInterval(3, 3, 2, 5), [0, 1]);
  assert.deepEqual(clipSegmentInterval(2, 2, 2, 5), [0, 1]);
  assert.equal(clipSegmentInterval(6, 6, 2, 5), null);
});
