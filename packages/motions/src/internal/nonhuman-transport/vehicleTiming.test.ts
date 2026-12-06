import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { findVehicleCrossings } from "./findVehicleCrossings";
import { findVehicleStretchesAbove } from "./findVehicleStretchesAbove";
import { mergeVehicleWindows } from "./mergeVehicleWindows";
import { prepareMonotoneInverse } from "./prepareMonotoneInverse";

describe("vehicle threshold timing", () => {
  const signal = (seconds: number): number =>
    (seconds - 1.5) * (4.5 - seconds);
  const edges = [0, 2, 4, 6];

  test("finds the entering and leaving crossings using prepared edge values", () => {
    const edgeReads: number[] = [];
    const interior = (seconds: number): number => {
      assert.ok(!edges.includes(seconds));
      return signal(seconds);
    };
    const crossings = findVehicleCrossings(interior, edges, (index) => {
      edgeReads.push(index);
      return signal(edges[index]!);
    });

    assert.deepEqual(crossings, [1.5, 4.500000000000001]);
    assert.deepEqual(edgeReads, [0, 1, 2, 3]);
  });

  test("returns the interval on the positive side of both crossings", () => {
    const stretches = findVehicleStretchesAbove(signal, edges);
    assert.equal(stretches.length, 1);
    assert.equal(stretches[0]!.start, 1.5);
    // The falling crossing is bracketed within a binary64 step of 4.5 s.
    assert.ok(Math.abs(stretches[0]!.end - 4.5) <= 1e-15);
    assert.deepEqual(findVehicleStretchesAbove(() => -1, edges), []);
    assert.deepEqual(findVehicleStretchesAbove(() => 0, edges), [
      { start: 0, end: 6 },
    ]);
  });
});

test("merges touching and nested windows with the first parking target", () => {
  const windows = [
    { start: 8, end: 9, target: 45 },
    { start: 3, end: 6, target: null },
    { start: 1, end: 3, target: 90 },
    { start: 4, end: 5, target: 180 },
  ];
  assert.deepEqual(mergeVehicleWindows(windows), [
    { start: 1, end: 6, target: 90 },
    { start: 8, end: 9, target: 45 },
  ]);
  assert.deepEqual(windows.map(({ start, end }) => [start, end]), [
    [8, 9],
    [3, 6],
    [1, 3],
    [4, 5],
  ]);
});

test("inverts traveled distance to the first second of a stationary interval", () => {
  // Travel is 2 m/s through second 2, holds until second 4, then resumes.
  const distance = (seconds: number): number =>
    2 * Math.min(seconds, 2) + 2 * Math.max(0, seconds - 4);
  const when = prepareMonotoneInverse(distance, 1, 6);

  assert.deepEqual([6, 4, 0, 8, 9, 3, 4].map(when), [
    5,
    2,
    1,
    6,
    Infinity,
    1.5,
    2,
  ]);
});
