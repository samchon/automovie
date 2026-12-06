import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareProjectSoftClothSelfContact } from "./prepareProjectSoftClothSelfContact";

test("refuses a lattice without faces or past the particle cap", () => {
  const refusal = {
    name: "RangeError",
    message:
      "Cloth self-contact needs at least two rows and columns and at most 16384 particles.",
  };
  for (const [columns, rows] of [
    [1, 2],
    [2, 1],
    [128, 129],
  ] as const)
    assert.throws(
      () =>
        prepareProjectSoftClothSelfContact({
          columns,
          rows,
          thickness: 0.05,
          friction: 0,
        }),
      refusal,
    );
});

test("refuses a flat half thickness and a negative friction", () => {
  for (const [thickness, friction] of [
    [0, 0],
    [0.05, -1],
  ] as const)
    assert.throws(
      () =>
        prepareProjectSoftClothSelfContact({
          columns: 2,
          rows: 2,
          thickness,
          friction,
        }),
      {
        name: "RangeError",
        message:
          "Cloth self-contact needs a positive half thickness and nonnegative friction.",
      },
    );
});

test("finds no contact on a flat still sheet", () => {
  // Vertex 0 lies 0.71 m from triangle (1, 2, 3) and the nonincident edges of
  // the 2 x 2 grid are 1 m apart, all beyond the 0.1 m gap.
  const flat: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1);
  const predicted: Float64Array = flat.slice();
  assert.deepEqual(
    prepareProjectSoftClothSelfContact({
      columns: 2,
      rows: 2,
      thickness: 0.05,
      friction: 0,
    })({ position: flat, predicted, inverseMass: Float64Array.of(1, 1, 1, 1) }),
    { faces: 0, edges: 0, swept: 0 },
  );
  assert.deepEqual(Array.from(predicted), Array.from(flat));
});

test("separates the grid's first and second rows where their edges cross", () => {
  // Row edges (0, 1) along x at z = 0 and (2, 3) along y at z = 0.05 cross at
  // their midpoints 0.05 m apart, 0.05 m inside the 0.1 m gap. With the second
  // row held, lambda = 0.05 / (2 / 4) and each free end moves 0.05 m down.
  const crossed: Float64Array = Float64Array.of(-1, 0, 0, 1, 0, 0, 0, -1, 0.05, 0, 1, 0.05);
  const predicted: Float64Array = crossed.slice();
  assert.deepEqual(
    prepareProjectSoftClothSelfContact({
      columns: 2,
      rows: 2,
      thickness: 0.05,
      friction: 0,
    })({ position: crossed, predicted, inverseMass: Float64Array.of(1, 1, 0, 0) }),
    { faces: 0, edges: 1, swept: 0 },
  );
  assert.ok(nclose(predicted[2]!, -0.05, 1e-15));
  assert.ok(nclose(predicted[5]!, -0.05, 1e-15));
  assert.equal(predicted[8], 0.05);
  assert.equal(predicted[11], 0.05);
});
