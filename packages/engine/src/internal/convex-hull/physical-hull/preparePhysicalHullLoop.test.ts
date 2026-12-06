import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalHullLoop } from "./preparePhysicalHullLoop";

describe("preparePhysicalHullLoop", () => {
  const points = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 1, y: 1, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0.5, y: 0.5, z: 0 },
    { x: 0, y: 0, z: 5 },
  ];
  // Twice the loop's signed area about +Z, by the shoelace sum.
  const area = (loop: number[]): number =>
    loop.reduce((sum: number, index: number, at: number) => {
      const p = points[index]!;
      const q = points[loop[(at + 1) % loop.length]!]!;
      return sum + p.x * q.y - q.x * p.y;
    }, 0);

  test("orders the member points' planar hull counter clockwise about the normal", () => {
    const loop = preparePhysicalHullLoop(points)(
      [true, true, true, true, true, false],
      { x: 0, y: 0, z: 1 },
    );
    assert.deepEqual([...loop].sort(), [0, 1, 2, 3]);
    assert.equal(area(loop), 2);
  });

  test("reverses the turn for the opposite normal", () => {
    const loop = preparePhysicalHullLoop(points)(
      [true, true, true, true, false, false],
      { x: 0, y: 0, z: -1 },
    );
    assert.deepEqual([...loop].sort(), [0, 1, 2, 3]);
    assert.equal(area(loop), -2);
  });

  test("skips non-members", () => {
    const loop = preparePhysicalHullLoop(points)(
      [true, true, false, true, false, false],
      { x: 0, y: 0, z: 1 },
    );
    assert.deepEqual([...loop].sort(), [0, 1, 3]);
  });
});
