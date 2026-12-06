import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineSoftBody as SoftBody } from "../index";

describe("AutoMovieEngineSoftBody.prepareProjectSoftCordSelfContact", () => {
  test("projects the eligible suffix of a single cell in segment order", () => {
    const rest = [
      0, 3, 0,
      4, 3, 0,
      4, 5, 0,
      0, 5, 0,
      0, 1, 0,
      4, 1, 0,
    ];
    const position = new Float64Array(rest);
    const predicted = position.slice();
    const project = SoftBody.prepareProjectSoftCordSelfContact({
      count: 6,
      radius: 2,
      friction: 0,
    });
    const contacts = project({
      position,
      predicted,
      inverseMass: Float64Array.of(1, 0, 0, 0, 0, 0),
    });
    // The upper strip is two meters from the first segment and pushes its
    // only movable endpoint down by two. The lower strip then shares that point.
    const separated = rest.slice();
    separated[1] = 1;
    assert.deepEqual([...predicted], separated);
    assert.deepEqual([...position], rest);
    assert.equal(contacts, 2);
  });

  test("finds one contact across the origin and both signed 32-bit cell boundaries", () => {
    // Antiparallel length-4, radius-2 segments 2 m apart, midpoints in adjacent 8 m cells.
    const project = SoftBody.prepareProjectSoftCordSelfContact({ count: 4, radius: 2, friction: 0 });
    for (const b of [0, -(2 ** 34), 2 ** 34]) {
      const position = Float64Array.of(b, b - 1, -b, b + 4, b - 1, -b, b + 4, b + 1, -b, b, b + 1, -b);
      const predicted = position.slice();
      assert.equal(project({ position, predicted, inverseMass: Float64Array.of(1, 1, 1, 1) }), 1);
      // Only the two closest endpoints move, one metre apart each.
      // Compared by value: a rewritten zero coordinate may change sign.
      const expected = [...position].map((value, i) => (i === 1 ? value - 1 : i === 10 ? value + 1 : value));
      assert.ok(predicted.every((value, i) => value === expected[i]));
    }
  });

  test("counts an immovable pair once when neighbouring cell coordinates round together", () => {
    const project = SoftBody.prepareProjectSoftCordSelfContact({ count: 4, radius: 2, friction: 0 });
    const far = 2 ** 57;
    const position = Float64Array.of(far, -1, 0, far, -1, 4, far, 1, 4, far, 1, 0);
    assert.equal(project({ position, predicted: position.slice(), inverseMass: new Float64Array(4) }), 1);
  });

  test("visits reversed candidate cells in segment order", () => {
    const project = SoftBody.prepareProjectSoftCordSelfContact({ count: 6, radius: 2, friction: 0 });
    const stacked = Float64Array.of(0, 0, 0, 4, 0, 0, 4, 2, 0, 0, 2, 0, 0, -2, 0, 4, -2, 0);
    const projected = stacked.slice();
    project({ position: stacked, predicted: projected, inverseMass: Float64Array.of(1, 0, 0, 0, 0, 0) });
    // The endpoint leaves the upper segment first and lands on the lower one.
    assert.equal(projected[1], -2);
  });

  test("splits normal and Coulomb sliding corrections by inverse mass at both signs of 2^53", () => {
    const project = SoftBody.prepareProjectSoftCordSelfContact({ count: 4, radius: 0.125, friction: 0.5 });
    for (const sign of [-1, 1]) {
      const x = sign * 2 ** 53;
      const predicted = Float64Array.of(x, 0, 0, x + 2 * sign, 0, 0, x + 2 * sign, 0.125, 0, x + 4 * sign, 0.125, 0);
      const position = predicted.slice();
      position[5] = -0.25;
      assert.equal(project({ position, predicted, inverseMass: Float64Array.of(0, 1, 3, 0) }), 1);
      // 0.125 m penetration and 0.25 m travel, of which friction removes 0.0625 m; both split 1:3.
      assert.deepEqual(
        [...predicted],
        [x, 0, 0, x + 2 * sign, -0.03125, -0.015625, x + 2 * sign, 0.21875, 0.046875, x + 4 * sign, 0.125, 0],
      );
    }
  });

  test("finds an immovable overlap where endpoint sums or cell indices overflow at 2^1023", () => {
    for (const x of [-(2 ** 1023), 2 ** 1023])
      for (const radius of [0.125, 2, 2 ** 992]) {
        const s = radius === 0.125 ? 0.0625 : 1;
        const position = Float64Array.of(x, -s, 0, x, -s, 4 * s, x, s, 4 * s, x, s, 0);
        const predicted = position.slice();
        const project = SoftBody.prepareProjectSoftCordSelfContact({ count: 4, radius, friction: 0 });
        assert.equal(project({ position, predicted, inverseMass: new Float64Array(4) }), 1, `${x} radius ${radius}`);
        assert.deepEqual([...predicted], [...position]);
      }
  });

  test("reads a source corrected by friction into a neighbouring cell for its next candidate", () => {
    const project = SoftBody.prepareProjectSoftCordSelfContact({ count: 6, radius: 2, friction: 1 });
    for (const x of [0, 2 ** 1023]) {
      const position = Float64Array.of(x, -2.875, 1, x, -1.875, 1, x, 3.125, 0, x, -4.875, 0, x, -7.125, -3, x, -13.125, -3);
      const predicted = position.slice();
      predicted[10] = -2.875;
      // The first contact restores y to -4.875 and z to -3, dropping the
      // midpoint into cell -1 of the 10 m grid; the 2.25 m gap to the later
      // candidate in cell -2 yields a 1.75 m normal and tangential correction.
      assert.equal(project({ position, predicted, inverseMass: Float64Array.of(0, 0, 0, 1, 0, 0) }), 2);
      assert.deepEqual([predicted[10], predicted[11]], [-3.125, -1.25]);
    }
  });
});
