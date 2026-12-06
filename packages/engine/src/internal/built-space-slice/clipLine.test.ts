import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ILine } from "./ILine";
import { builtSpaceContainmentSlack } from "./builtSpaceContainmentSlack";
import { clipLine } from "./clipLine";

const LINE: ILine = { a: 0, b: 1, e: 0, x0: 0, z0: 0, dx: 1, dz: 0 };
const half = (a: number, b: number, e: number): ILine => ({ a, b, e, x0: 0, z0: 0, dx: 0, dz: 0 });

test("the window bounds what the half-planes leave", () => {
  assert.deepEqual(
    clipLine(LINE, [LINE, half(1, 0, 2)], { min: { x: -3, y: 0, z: -3 }, max: { x: 1, y: 0, z: 1 } }),
    { lo: -3, hi: 1 },
  );
  assert.deepEqual(
    clipLine(LINE, [LINE, half(1, 0, 2)], { min: { x: -3, y: 0, z: -3 }, max: { x: 9, y: 0, z: 1 } }),
    { lo: -3, hi: 2 + builtSpaceContainmentSlack },
  );
});

test("the line's own half-plane does not refuse it", () => {
  // Without excluding itself the line would face z <= 0 at rate 0 and pass
  // anyway; a shifted copy of it shows the exclusion is by identity.
  const shifted: ILine = { ...LINE, e: -1 };
  assert.equal(clipLine(LINE, [LINE, shifted], { min: { x: -1, y: 0, z: -1 }, max: { x: 1, y: 0, z: 1 } }), null);
});

test("a window off the line's fixed coordinate refuses it", () => {
  assert.equal(clipLine(LINE, [LINE], { min: { x: -1, y: 0, z: 0.5 }, max: { x: 1, y: 0, z: 1 } }), null);
});

test("a diagonal line is cut by both window axes", () => {
  const diagonal: ILine = { a: -Math.SQRT1_2, b: Math.SQRT1_2, e: 0, x0: 0, z0: 0, dx: Math.SQRT1_2, dz: Math.SQRT1_2 };
  const interval = clipLine(diagonal, [diagonal], { min: { x: -1, y: 0, z: -2 }, max: { x: 2, y: 0, z: 1 } })!;
  // x in [-1, 2] and z in [-2, 1] meet at s * sqrt(1/2) in [-1, 1].
  assert.ok(Math.abs(interval.lo + Math.SQRT2) <= 1e-12);
  assert.ok(Math.abs(interval.hi - Math.SQRT2) <= 1e-12);
});
