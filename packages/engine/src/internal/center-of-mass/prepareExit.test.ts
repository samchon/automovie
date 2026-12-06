import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareExit } from "./prepareExit";

const square = [
  { x: 0, y: 0, z: 0 },
  { x: 1, y: 0, z: 0 },
  { x: 1, y: 0, z: 1 },
  { x: 0, y: 0, z: 1 },
];

describe("prepareExit", (): void => {
  test("reads how far along the direction the point stays inside", (): void => {
    const exit = prepareExit(square);
    assert.equal(exit({ x: 0.5, y: 0, z: 0.5 }, { x: 1, y: 0, z: 0 }), 0.5);
    assert.equal(exit({ x: 0.25, y: 0, z: 0.5 }, { x: -1, y: 0, z: 0 }), 0.25);
    // The travel is measured in units of the direction.
    assert.equal(exit({ x: 0.5, y: 0, z: 0.5 }, { x: 2, y: 0, z: 0 }), 0.25);
  });

  test("falls back to the signed margin outside the hull", (): void => {
    const exit = prepareExit(square);
    assert.ok(Math.abs(exit({ x: 2, y: 0, z: 0.5 }, { x: 1, y: 0, z: 0 }) + 1) <= 1e-15);
  });
});
