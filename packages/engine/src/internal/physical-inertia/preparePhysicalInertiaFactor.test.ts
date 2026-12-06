import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalInertiaFactor } from "./preparePhysicalInertiaFactor";

describe("preparePhysicalInertiaFactor", () => {
  it("copies the authoritative upper triangle and solves the known tensor product", () => {
    const matrix = [
      [4, 1, 0.5],
      [400, 3, 1],
      [500, 600, 2],
    ];
    const factor = preparePhysicalInertiaFactor(matrix);
    assert.ok(factor);
    matrix[0]!.fill(200);

    const velocity = { x: 1, y: -2, z: 3 };
    const momentum = { x: 3.5, y: -2, z: 4.5 };
    const product = factor.apply(velocity);
    assert.deepEqual(product, momentum);
    product.y = 100;
    assert.deepEqual(factor.apply(velocity), momentum);

    const solved = factor.solve(momentum);
    assert.ok(Math.abs(solved.x - 1) < 1e-12);
    assert.ok(Math.abs(solved.y + 2) < 1e-12);
    assert.ok(Math.abs(solved.z - 3) < 1e-12);
  });

  it("keeps direct independent division and equilibrates large coupled axes", () => {
    const diagonal = preparePhysicalInertiaFactor([
      [2, 0, 0],
      [0, 4, 0],
      [0, 0, 8],
    ]);
    assert.ok(diagonal);
    assert.deepEqual(diagonal.solve({ x: -0, y: -6, z: 24 }), {
      x: -0,
      y: -1.5,
      z: 3,
    });

    const coupled = preparePhysicalInertiaFactor([
      [1e-300, 0, 0],
      [0, 1e300, 2.5e299],
      [0, 2.5e299, 1e300],
    ]);
    assert.ok(coupled);
    const solved = coupled.solve({ x: -0, y: 1e300, z: 1e300 });
    assert.ok(Object.is(solved.x, -0));
    assert.ok(Math.abs(solved.y - 0.8) < 1e-12);
    assert.ok(Math.abs(solved.z - 0.8) < 1e-12);
  });

  it("refuses a nonpositive diagonal and each nonpositive Schur pivot", () => {
    for (const invalid of [
      [[0, 0, 0], [0, 1, 0], [0, 0, 1]],
      [[1, 1, 0], [1, 1, 0], [0, 0, 1]],
      [[1, 0, 0], [0, 1, 2], [0, 2, 1]],
    ])
      assert.equal(preparePhysicalInertiaFactor(invalid), null);
  });
});
