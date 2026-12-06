import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boxSiegeClearance } from "./boxSiegeClearance";

/** Asserts `low` bounds `exact` from below within a few binary64 places. */
function bounds(low: number, exact: number): void {
  assert.ok(low <= exact && exact - low <= 1e-12, `${low} does not bound ${exact} closely from below`);
}

const SIZE = { x: 0.2, y: 0.2, z: 0.2 };

test("lowers a box a metre above its pivot by its swing about -X", (): void => {
  // A 0.2 m cube centred 1 m above a pivot 2 m up.
  const at = { x: 0, y: 3, z: 0 };
  bounds(boxSiegeClearance(at, SIZE, 2, 0, 0), 2.9);
  // A quarter turn lays it level with the pivot.
  bounds(boxSiegeClearance(at, SIZE, 2, 0, 90), 1.9);
  // Before half a turn the far corner, 1.1 m out and 0.1 m aside, passes its own lowest.
  bounds(boxSiegeClearance(at, SIZE, 2, 0, 180), 2 - Math.hypot(1.1, 0.1));
});

test("lets a corner sweep lowest over a whole turn", (): void => {
  // A unit cube centred on the pivot: its corners sit √0.5 off the axis in the turning plane.
  bounds(boxSiegeClearance({ x: 0, y: 2, z: 0 }, { x: 1, y: 1, z: 1 }, 2, 0, 360), 2 - Math.SQRT1_2);
});
