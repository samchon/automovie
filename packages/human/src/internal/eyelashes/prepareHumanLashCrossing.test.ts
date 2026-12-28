import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanLashCrossing } from "./prepareHumanLashCrossing";

test("a fold sharing one corner cuts a lash halfway along its first segment", (): void => {
  // The first triangle holds the root. The second leaves it at the top
  // corner and crosses the X axis 0.5 mm in front of the seat.
  const positions = [
    0, 1, 0, 0, -1, 1, 0, -1, -1, 1, -1, 1, 1, -1, -1, 0, 1, 0,
  ].map((mm) => mm / 1000);
  for (const corner of [0, 5]) {
    const crosses = prepareHumanLashCrossing(
      { positions, indices: [0, 1, 2, corner, 3, 4] }, [{ seat: [0, 0, 0] }], 0.001,
    );
    for (const [mm, hit] of [[1, true], [0.25, false], [-1, false]] as const)
      assert.equal(crosses([0, 0, 0], new Float64Array([0, 0, 0, mm / 1000, 0, 0])), hit);
  }
});

test("crossing detection handles triangles spanning multiple lateral bins and misses outside bounds", (): void => {
  // Two baffles at opposite ends of a 30 mm lid (z=0.002 and z=0.028) plus one wide baffle spanning z=[0.010, 0.020].
  const positions: number[] = [
    0.0005, -0.002, 0.001, 0.0005, 0.002, 0.001, 0.0005, 0, 0.003,
    0.0005, -0.002, 0.027, 0.0005, 0.002, 0.027, 0.0005, 0, 0.029,
    0.0005, -0.002, 0.010, 0.0005, 0.002, 0.010, 0.0005, 0, 0.020,
  ];
  const indices: number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const crosses = prepareHumanLashCrossing(
    { positions, indices },
    [{ seat: [0, 0, 0] }, { seat: [0, 0, 0.03] }],
    0.005,
  );
  const shaft = new Float64Array([0, 0, 0, 0.001, 0, 0]);
  assert.equal(crosses([0, 0, 0.002], shaft), true);
  assert.equal(crosses([0, 0, 0.015], shaft), true);
  assert.equal(crosses([0, 0, 0.028], shaft), true);
  assert.equal(crosses([0, 0, 0.006], shaft), false);
  assert.equal(crosses([0, 0, 0.05], shaft), false);
});
