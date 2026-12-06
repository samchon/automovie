import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { along } from "./along";
import { samplePoint } from "./samplePoint";

const segment = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) =>
  [samplePoint(a, a, 0), samplePoint(b, b, 0)] as const;

describe("along", (): void => {
  test("measures the fraction on the segment's widest axis", (): void => {
    const s = segment({ x: 0, y: 0, z: 0 }, { x: 1, y: 4, z: 0 });
    // y spans 4, the widest; a point at y = 1 lies a quarter along.
    assert.equal(along(s, { x: 99, y: 1, z: -5 }), 0.25);
  });

  test("clamps beyond either end", (): void => {
    const s = segment({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -2 });
    assert.equal(along(s, { x: 0, y: 0, z: 1 }), 0);
    assert.equal(along(s, { x: 0, y: 0, z: -3 }), 1);
  });

  test("reads a degenerate segment at its start", (): void => {
    const s = segment({ x: 1, y: 1, z: 1 }, { x: 1, y: 1, z: 1 });
    assert.equal(along(s, { x: 5, y: 5, z: 5 }), 0);
  });
});
