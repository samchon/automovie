import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pointAlong } from "./pointAlong";
import { samplePoint } from "./samplePoint";

describe("pointAlong", (): void => {
  test("blends the segment's approximate endpoints", (): void => {
    const a = { x: 0, y: 2, z: -4 };
    const b = { x: 8, y: 2, z: 4 };
    const s = [samplePoint(a, a, 0), samplePoint(b, b, 0)] as const;
    assert.deepEqual(pointAlong(s, 0.25), { x: 2, y: 2, z: -2 });
    assert.deepEqual(pointAlong(s, 1), b);
  });
});
