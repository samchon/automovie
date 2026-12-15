
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IVehicleWindow } from "./IVehicleWindow";
import { mergeVehicleWindows } from "./mergeVehicleWindows";

describe("mergeVehicleWindows", () => {
  test("merges overlapping and touching stretches, parking as the first does", () => {
    const merged = mergeVehicleWindows([
      { start: 4, end: 6, target: null },
      { start: 0, end: 2, target: 90 },
      { start: 1, end: 3, target: 270 },
      { start: 3, end: 3.5, target: null },
    ]);
    assert.deepEqual(merged, [
      { start: 0, end: 3.5, target: 90 },
      { start: 4, end: 6, target: null },
    ]);
  });

  test("keeps a stretch inside another within it", () => {
    assert.deepEqual(
      mergeVehicleWindows([
        { start: 0, end: 10, target: 0 },
        { start: 2, end: 3, target: 180 },
      ]),
      [{ start: 0, end: 10, target: 0 }],
    );
  });

  test("leaves its input untouched", () => {
    const windows: IVehicleWindow[] = [
      { start: 0, end: 2, target: 0 },
      { start: 1, end: 5, target: 0 },
    ];
    mergeVehicleWindows(windows);
    assert.deepEqual(windows[0], { start: 0, end: 2, target: 0 });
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
});
