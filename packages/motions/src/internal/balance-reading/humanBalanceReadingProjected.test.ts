import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanBalanceReadingProjected } from "./humanBalanceReadingProjected";

const base = [
  { x: -0.1, y: 0, z: -0.12 },
  { x: 0.1, y: 0, z: 0.14 },
  { x: 0.1, y: 0, z: -0.12 },
  { x: -0.1, y: 0, z: 0.1 },
];

test("measures the centre ahead of the middle of the base along the heading", (): void => {
  // Along +z the base runs from -0.12 to 0.14, so its middle is at 0.01.
  assert.ok(
    Math.abs(humanBalanceReadingProjected({ base, centre: { x: 0, y: 1, z: 0.05 } }, { x: 0, y: 0, z: 1 }) - 0.04) < 1e-15,
  );
  assert.ok(
    Math.abs(humanBalanceReadingProjected({ base, centre: { x: 0, y: 1, z: 0.05 } }, { x: 0, y: 0, z: -1 }) + 0.04) < 1e-15,
  );
});

test("ignores the height and the lateral offset of the centre", (): void => {
  const forward = { x: 1, y: 0, z: 0 };
  const read = (centre: { x: number; y: number; z: number }): number =>
    humanBalanceReadingProjected({ base, centre }, forward);
  assert.equal(read({ x: 0.3, y: 0.2, z: 5 }), read({ x: 0.3, y: 1.9, z: -2 }));
  assert.equal(read({ x: 0.3, y: 1, z: 0 }), 0.3);
});
