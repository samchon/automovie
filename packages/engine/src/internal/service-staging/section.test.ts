import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { section } from "./section";

void test("samples a regular polygon counterclockwise from +x", (): void => {
  const square = section(2, 4);
  assert.equal(square.length, 4);
  const expected: [number, number][] = [
    [2, 0],
    [0, 2],
    [-2, 0],
    [0, -2],
  ];
  square.forEach((point, index: number): void => {
    assert.ok(Math.abs(point.x - expected[index]![0]) < 1e-15);
    assert.ok(Math.abs(point.y - expected[index]![1]) < 1e-15);
  });
  for (const point of section(0.05, 12)) assert.ok(Math.abs(Math.hypot(point.x, point.y) - 0.05) < 1e-16);
});
