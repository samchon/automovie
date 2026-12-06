import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureRestVertices } from "./measureRestVertices";

describe("measureRestVertices", (): void => {
  test("bounds every visited point on each axis", (): void => {
    assert.deepEqual(
      measureRestVertices((visit): void => {
        visit({ x: 1, y: -2, z: 0 });
        visit({ x: -3, y: 4, z: 0.5 });
        visit({ x: 0, y: 0, z: -1 });
      }),
      { min: { x: -3, y: -2, z: -1 }, max: { x: 1, y: 4, z: 0.5 } },
    );
  });

  test("returns a degenerate box for a single point", (): void => {
    assert.deepEqual(
      measureRestVertices((visit): void => visit({ x: 1, y: 2, z: 3 })),
      { min: { x: 1, y: 2, z: 3 }, max: { x: 1, y: 2, z: 3 } },
    );
  });

  test("returns null when nothing is visited", (): void => {
    assert.equal(measureRestVertices((): void => {}), null);
  });
});
