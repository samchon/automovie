import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSoftBodyWindAcceleration } from "./prepareSoftBodyWindAcceleration";

test("reads no acceleration without wind at any time", () => {
  const read: (t: number) => number = prepareSoftBodyWindAcceleration({
    wind: null,
  });
  for (const t of [-1, 0, 0.3, 1e9]) assert.equal(read(t), 0);
});

test("reads a triangle gust peaking at each cycle's start", () => {
  const read: (t: number) => number = prepareSoftBodyWindAcceleration({
    wind: {
      direction: { x: 1, y: 0, z: 0 },
      acceleration: 1,
      gustAcceleration: 0.5,
      gustHz: 2,
    },
  });
  // Two cycles a second: the peak a + g at each start, a at the quarters, the
  // trough a - g at each half cycle.
  assert.deepEqual(
    [0, 0.125, 0.25, 0.375, 0.5, 0.75, 1].map(read),
    [1.5, 1, 0.5, 1, 1.5, 0.5, 1.5],
  );
});

test("keeps a steady draught when the gust is still", () => {
  const read: (t: number) => number = prepareSoftBodyWindAcceleration({
    wind: {
      direction: { x: 0, y: 0, z: 1 },
      acceleration: 3,
      gustAcceleration: 0,
      gustHz: 0,
    },
  });
  assert.deepEqual([0, 0.2, 7].map(read), [3, 3, 3]);
});
