import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalStanceSupportShrink } from "./preparePhysicalStanceSupportShrink";

describe("preparePhysicalStanceSupportShrink", () => {
  const key = (p: { x: number; z: number }): string => `${Math.round(p.x * 1e9) / 1e9},${Math.round(p.z * 1e9) / 1e9}`;
  const square = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 1, y: 0, z: 1 },
    { x: 0, y: 0, z: 1 },
  ];

  test("moves every edge in by the margin", () => {
    const inner = preparePhysicalStanceSupportShrink(0.1)(square);
    assert.deepEqual(inner.map(key).sort(), ["0.1,0.1", "0.1,0.9", "0.9,0.1", "0.9,0.9"]);
  });

  test("collapses to the mean when the inner corners leave the polygon", () => {
    // The triangle's inradius is (2 - sqrt 2) / 2 < 0.5.
    const triangle = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    const [mean, ...rest] = preparePhysicalStanceSupportShrink(0.5)(triangle);
    assert.equal(rest.length, 0);
    assert.ok(Math.abs(mean!.x - 1 / 3) < 1e-15 && Math.abs(mean!.z - 1 / 3) < 1e-15);
  });

  test("copies a degenerate polygon or a zero margin", () => {
    const line = square.slice(0, 2);
    const out = preparePhysicalStanceSupportShrink(0.1)(line);
    assert.deepEqual(out, line);
    assert.notEqual(out[0], line[0]);
    assert.deepEqual(preparePhysicalStanceSupportShrink(0)(square), square);
  });
});
