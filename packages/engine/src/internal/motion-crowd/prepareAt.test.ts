import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAt } from "./prepareAt";

describe("prepareAt", () => {
  test("reads the agent's own [x, z, vx, vz] block as a ground-plane pose", () => {
    const asked: [number, number][] = [];
    const read = prepareAt(
      {
        slice: (offset: number, width: number) => {
          asked.push([offset, width]);
          return (t: number): number[] => [t, -t, 2 * t, -0];
        },
      },
      3,
    );
    assert.deepEqual(asked, [[12, 4]]);
    const at = read(1.5);
    assert.deepEqual(at.position, { x: 1.5, y: 0, z: -1.5 });
    assert.deepEqual(at.velocity, { x: 3, y: 0, z: -0 });
    assert.ok(Object.is(at.velocity.z, -0));
  });

  test("returns a fresh pose per read", () => {
    const read = prepareAt({ slice: () => () => [1, 2, 3, 4] }, 0);
    const first = read(0);
    first.position.x = 99;
    assert.equal(read(0).position.x, 1);
  });
});
