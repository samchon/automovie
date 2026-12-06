import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bakeTerrainHeight } from "./bakeTerrainHeight";

const ORIGIN = { x: 0, y: 0, z: 0 };

test("bakes a plane at the first lattice, whose bilinear cells reproduce it exactly", (): void => {
  // 10 by 6 m at a 3 m pitch: ceil(10/3) = 4 columns of 2.5 m, ceil(6/3) = 2 rows of 3 m.
  const plane = ({ x, z }: { x: number; z: number }): number => 1 + 0.5 * x - 0.25 * z;
  const field = bakeTerrainHeight("parcel", ORIGIN, { width: 10, depth: 6 }, 3, 1e-9, plane);
  assert.equal(field.columns, 5);
  assert.equal(field.rows, 3);
  assert.equal(field.spacingX, 2.5);
  assert.equal(field.spacingZ, 3);
  for (let row = 0; row < field.rows; ++row)
    for (let column = 0; column < field.columns; ++column)
      assert.ok(Math.abs((field.samples[row * field.columns + column] ?? NaN) - plane({ x: 2.5 * column, z: 3 * row })) <= 1e-12, `${row} ${column}`);
});

test("halves a saddle's lattice until its bilinear error s^2 / 4 meets the tolerance, sampling each point once", (): void => {
  // On x z a cell of side s twists by s^2, so its bilinear error is s^2 / 4: 4, 1, then 0.25 <= 0.3.
  let calls: number = 0;
  const field = bakeTerrainHeight("parcel", ORIGIN, { width: 8, depth: 8 }, 4, 0.3, ({ x, z }) => {
    ++calls;
    return x * z;
  });
  assert.equal(field.spacingX, 1);
  assert.equal(field.spacingZ, 1);
  assert.equal(field.columns, 9);
  assert.equal(field.rows, 9);
  // The coarser lattices' samples are reused, so the 81 final points are each sampled once.
  assert.equal(calls, 81);
});

test("refuses a lattice past a million samples, with the advice it is given", (): void => {
  assert.throws(() => bakeTerrainHeight("parcel", ORIGIN, { width: 8, depth: 8 }, 4, 1e-12, ({ x, z }) => x * z, "widen the paths"), {
    name: "AutoMovieArchetypeRefusal",
    archetype: "parcel",
    axis: "samples",
    feasible: { kind: "range", minimum: null, maximum: 1_000_000, unit: "samples" },
    fix: "widen the paths",
  });
});
