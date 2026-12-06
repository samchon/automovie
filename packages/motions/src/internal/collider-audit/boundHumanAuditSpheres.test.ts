import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boundHumanAuditSpheres } from "./boundHumanAuditSpheres";

describe("boundHumanAuditSpheres", () => {
  test("spans every sphere's reach on each axis", () => {
    // A unit sphere at the origin reaches -1..1 on each axis; one of radius
    // 0.5 at (3, -2, 0.25) reaches 2.5..3.5, -2.5..-1.5 and -0.25..0.75. The
    // box spans both: x -1..3.5, y -2.5..1, z -1..1.
    const out: Float64Array = new Float64Array(6);
    boundHumanAuditSpheres(
      out,
      0,
      [
        { x: 0, y: 0, z: 0 },
        { x: 3, y: -2, z: 0.25 },
      ],
      [1, 0.5],
    );
    assert.deepEqual([...out], [-1, -2.5, -1, 3.5, 1, 1]);
  });

  test("writes its own six numbers alone and overwrites a stale box", () => {
    const out: Float64Array = new Float64Array(18).fill(7);
    boundHumanAuditSpheres(out, 6, [{ x: 1, y: 2, z: 3 }], [0]);
    assert.deepEqual(
      [...out],
      [7, 7, 7, 7, 7, 7, 1, 2, 3, 1, 2, 3, 7, 7, 7, 7, 7, 7],
    );
  });

  test("gives a body without spheres the empty box", () => {
    const out: Float64Array = new Float64Array(6);
    boundHumanAuditSpheres(out, 0, [], []);
    assert.deepEqual(
      [...out],
      [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity],
    );
  });
});
