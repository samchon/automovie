import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { cylinderSiegeClearance } from "./cylinderSiegeClearance";

/** Asserts `low` bounds `exact` from below within a few binary64 places. */
function bounds(low: number, exact: number): void {
  assert.ok(low <= exact && exact - low <= 1e-12, `${low} does not bound ${exact} closely from below`);
}

test("lowers an X axle a metre above its pivot by its radius under its swung centreline", (): void => {
  const from = { x: -1, y: 3, z: 0 };
  const to = { x: 1, y: 3, z: 0 };
  bounds(cylinderSiegeClearance(from, to, 0.1, 2, 0, 0), 2.9);
  bounds(cylinderSiegeClearance(from, to, 0.1, 2, 0, 180), 0.9);
  bounds(cylinderSiegeClearance(from, to, 0.1, 2, 0, 360), 0.9);
});

test("lays a sagittal arm level with the pivot after a quarter turn", (): void => {
  // An upright 1 m arm from 0.5 to 1.5 m above a pivot 2 m up, 0.1 m in radius.
  const from = { x: 0, y: 2.5, z: 0 };
  const to = { x: 0, y: 3.5, z: 0 };
  bounds(cylinderSiegeClearance(from, to, 0.1, 2, 0, 0), 2.5);
  bounds(cylinderSiegeClearance(from, to, 0.1, 2, 0, 90), 1.9);
  // Before half a turn the far rim, 1.5 m out and 0.1 m aside, passes its own lowest.
  bounds(cylinderSiegeClearance(from, to, 0.1, 2, 0, 180), 2 - Math.hypot(1.5, 0.1));
});

test("refuses a zero-length axis, a negative radius and an oblique axis", (): void => {
  const at = { x: 0, y: 3, z: 0 };
  for (const [from, to, radius] of [
    [at, at, 0.1],
    [at, { x: 0, y: 4, z: 0 }, -0.1],
    [at, { x: 1, y: 4, z: 0 }, 0.1],
  ] satisfies [typeof at, typeof at, number][])
    assert.throws(() => cylinderSiegeClearance(from, to, radius, 2, 0, 90), RangeError);
});
