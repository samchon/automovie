import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { rotate } from "./rotate";

const close = (actual: readonly number[], expected: readonly number[]): void =>
  actual.forEach((v: number, i: number): void =>
    assert.ok(Math.abs(v - expected[i]!) < 1e-15, `${actual} vs ${expected}`),
  );

describe("rotate", () => {
  test("turns +X to +Y by a right-handed quarter turn about +Z", () => {
    close(rotate([1, 0, 0], [0, 0, 1], Math.PI / 2), [0, 1, 0]);
  });

  test("leaves a vector along the axis unchanged", () => {
    close(rotate([0, 0, 2], [0, 0, 1], 1.234), [0, 0, 2]);
  });

  test("keeps length and returns to the start after opposite turns", () => {
    const axis: [number, number, number] = [1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3)];
    const turned = rotate([1, 2, 3], axis, 0.7);
    assert.ok(Math.abs(Math.hypot(...turned) - Math.hypot(1, 2, 3)) < 1e-14);
    close(rotate(turned, axis, -0.7), [1, 2, 3]);
  });

  test("permutes the axes by a third of a turn about the diagonal", () => {
    const axis: [number, number, number] = [1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3)];
    close(rotate([1, 0, 0], axis, (2 * Math.PI) / 3), [0, 1, 0]);
  });
});
