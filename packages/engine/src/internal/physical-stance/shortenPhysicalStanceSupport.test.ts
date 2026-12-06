import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { shortenPhysicalStanceSupport } from "./shortenPhysicalStanceSupport";

describe("shortenPhysicalStanceSupport", () => {
  const line = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 4, y: 0, z: 0 },
  ];

  test("pulls the farthest pair in by the margin", () => {
    assert.deepEqual(shortenPhysicalStanceSupport(line, 0.5), [
      { x: 0.5, y: 0, z: 0 },
      { x: 3.5, y: 0, z: 0 },
    ]);
  });

  test("collapses to the midpoint when the margins meet", () => {
    assert.deepEqual(shortenPhysicalStanceSupport(line, 2), [{ x: 2, y: 0, z: 0 }]);
  });

  test("copies fewer than two points", () => {
    const one = [{ x: 1, y: 2, z: 3 }];
    const out = shortenPhysicalStanceSupport(one, 1);
    assert.deepEqual(out, one);
    assert.notEqual(out[0], one[0]);
  });
});
