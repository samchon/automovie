import { nclose } from "@automovie/config";
import type { AutoMovieGeometrySheetMeshOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { sheetHold } from "./sheetHold";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** An upright cloth, 0.4 m wide and 0.3 m high, whose lower side lies at the height 0. */
const cloth: AutoMovieGeometrySheetMeshOperations.ISheetForm = {
  origin: { x: 0, y: 0, z: 0 },
  along: { x: 1, y: 0, z: 0 },
  across: { x: 0, y: 1, z: 0 },
  outline: [[-0.2, 0], [0.2, 0], [0.2, 0.3], [-0.2, 0.3]].map(([x, z]) => ({ x: x!, y: 0, z: z! })),
  thickness: 0.001,
  area: 0.12,
};

type Corner = readonly [x: number, y: number, z?: number];

function holdOf(corners: readonly Corner[], patch: boolean = false, up: IAutoMovieVector3 = UP, form = cloth): ReturnType<typeof sheetHold> {
  return sheetHold(form, corners.map(([x, y, z = 0]) => ({ x, y, z })), patch, up);
}

/** @param derived Whether the cells serve at every bending length, or the least one from which they do. */
function expectHold(actual: ReturnType<typeof sheetHold>, width: number, breadth: number, derived: boolean | number): void {
  assert.ok(actual !== null);
  assert.ok(nclose(actual.width, width, 1e-12), `width ${actual.width} for ${width}`);
  assert.ok(nclose(actual.breadth, breadth, 1e-12), `breadth ${actual.breadth} for ${breadth}`);
  if (typeof derived === "boolean") assert.equal(actual.derivedFrom, derived ? 0 : Infinity);
  else assert.ok(nclose(actual.derivedFrom, derived, 1e-12), `derived from ${actual.derivedFrom} for ${derived}`);
}

describe("The hold of a sheet", (): void => {
  test("is derived on a rectangle only where a level line above it takes the whole breadth", (): void => {
    expectHold(holdOf([[-0.2, 0.3], [0.2, 0.3]]), 0.4, 0.4, true);
    expectHold(holdOf([[-0.2, 0.3], [0, 0.3], [0.2, 0.3]]), 0.4, 0.4, true);
    // What stands out beside the sheet holds nothing of it.
    expectHold(holdOf([[-1, 0.3], [1, 0.3]]), 0.4, 0.4, true);
    expectHold(holdOf([[-0.2, 0.3], [0.1999, 0.3]]), 0.3999, 0.4, false);
    expectHold(holdOf([[-0.05, 0.3], [0.05, 0.3]]), 0.1, 0.4, false);
    // A face that stands on the plane of the sheet meets it in a line.
    expectHold(holdOf([[-0.2, 0.3, -0.01], [0.2, 0.3, -0.01], [0.2, 0.3, 0.01], [-0.2, 0.3, 0.01]], true), 0.4, 0.4, true);
  });

  test("a level line keeps its clipped interval and the perpendicular depth in either order", () => {
    for (const [left, right, start, width] of [
      [-1, -0.1, 0, 0.1],
      [-0.05, 0.05, 0.15, 0.1],
      [0.1, 1, 0.3, 0.1],
      [-1, 1, 0, 0.4],
    ] as const) {
      const hold = holdOf([[left, 0.3], [right, 0.3]]);
      assert.ok(hold && hold.start !== undefined && hold.depth !== undefined);
      assert.ok(nclose(hold.start, start, 1e-12));
      assert.ok(nclose(hold.width, width, 1e-12));
      assert.ok(nclose(hold.depth, 0.3, 1e-12));
      assert.ok(hold.start >= 0 && hold.start <= hold.breadth - hold.width);
      assert.deepEqual(holdOf([[right, 0.3], [left, 0.3]]), hold);
    }
    const up = { x: 0, y: 0, z: 1 };
    const along = holdOf([[-0.2, 0.25], [-0.2, 0.1]], false, up);
    assert.ok(along && along.start !== undefined && along.depth !== undefined);
    assert.ok(nclose(along.start, 0.1, 1e-12));
    assert.ok(nclose(along.depth, 0.4, 1e-12));
    const triangle = { ...cloth, outline: cloth.outline.slice(0, 3), area: 0.06 };
    const base = holdOf([[-0.2, 0], [0.2, 0]], false, UP, triangle);
    assert.ok(base && base.depth !== undefined && nclose(base.depth, 0.3, 1e-12));
    for (const other of [
      holdOf([[0, 0.3]]),
      holdOf([[-0.2, 0.3], [0.2, 0]]),
      holdOf([[-0.1, 0.3], [0.1, 0.3]], true),
    ]) {
      assert.ok(other);
      assert.equal(other.start, undefined);
      assert.equal(other.depth, undefined);
    }
  });

  test("has no width along a line that is not level, whose upper end can bear the whole weight", (): void => {
    expectHold(holdOf([[-0.2, 0], [-0.2, 0.3]]), 0, 0.3, false);
    // Along the diagonal the sheet measures its 0.5 m.
    expectHold(holdOf([[-0.2, 0.3], [0.2, 0]]), 0, 0.5, false);
    const leaning = (rise: number): IAutoMovieVector3 => ({ x: rise, y: Math.sqrt(1 - rise * rise), z: 0 });
    const upper: readonly Corner[] = [[-0.2, 0.3], [0.2, 0.3]];
    // The coordinates of 0.3 m may be off by 32 units of rounding, 2.1e-15 m, and the ends lie 0.4 m apart.
    expectHold(holdOf(upper, false, leaning(1e-15)), 0.4, 0.4, true);
    expectHold(holdOf(upper, false, leaning(1e-13)), 0, 0.4, false);
    // On a sheet that lies level each line is level.
    expectHold(holdOf([[-0.2, 0], [-0.2, 0.3]], false, { x: 0, y: 0, z: 1 }), 0.3, 0.3, true);
  });

  test("lies on the outline where only rounding puts it beside, and is unknown farther out", (): void => {
    expectHold(holdOf([[-0.2, 0.3 + 1e-15], [0.2, 0.3 + 1e-15]]), 0.4, 0.4, true);
    expectHold(holdOf([[-0.2, 0.3], [0.2, 0.3 + 1e-15]]), 0.4, 0.4, true);
    assert.equal(holdOf([[-0.2, 0.3 + 1e-13], [0.2, 0.3 + 1e-13]]), null);
    // Beyond a corner no part of the line meets the sheet, though it passes both of the sides there.
    assert.equal(holdOf([[0.1, 0.5], [0.5, 0.1]]), null);
  });

  test("is derived at any depth where the sheet leaves it up to 30 degrees upward, and more steeply only up to the bending length", (): void => {
    const lower: readonly Corner[] = [[-0.2, 0], [0.2, 0]];
    /** The way upward, with the sheet leaving its lower side at some degrees from the plumb line. */
    const leaving = (degrees: number): IAutoMovieVector3 =>
      ({ x: 0, y: -Math.cos((degrees * Math.PI) / 180), z: Math.sin((degrees * Math.PI) / 180) });
    // At 120 degrees the free side stands half the depth above the line. The coordinates may be off by 2.1e-15 m.
    for (const degrees of [0, 0.5, 60, -60, 90, -90, 105, 120, -120])
      expectHold(holdOf(lower, false, leaving(degrees)), 0.4, 0.4, true);
    // The sheet is 0.3 m deep, and at 180 degrees it stands on its lower side.
    for (const degrees of [120.001, -120.001, 150, 180]) expectHold(holdOf(lower, false, leaving(degrees)), 0.4, 0.4, 0.3);
    // A line over the middle has a part of the sheet above and one below.
    expectHold(holdOf([[-0.2, 0.15], [0.2, 0.15]]), 0.4, 0.4, false);
  });

  test("is an estimate where the clamp is no small part of the depth, or wider for the rounding of far coordinates", (): void => {
    /** A cloth 1 m wide that hangs from the height 0. The clamp of its line takes 1 / 262144 of the side of a square of its area. */
    const derivedFrom = (depth: number, far: number = 0): number => holdOf([[far, 0], [far + 1, 0]], false, UP, {
      ...cloth,
      // A form states its corners along both threads from the origin of the frame.
      outline: [[far, -depth], [far + 1, -depth], [far + 1, 0], [far, 0]].map(([x, z]) => ({ x: x!, y: 0, z: z! })),
      area: depth,
    })!.derivedFrom;
    // A hundred clamps are as deep as the sheet at (100 / 262144)², which is 1.455e-7 m.
    assert.deepEqual([1, 1.5e-7, 1.4e-7].map((depth) => derivedFrom(depth)), [0, 0, Infinity]);
    assert.deepEqual([4e5, 6e5].map((far) => derivedFrom(1, far)), [0, Infinity]);
  });

  test("is an estimate on a sheet of uneven depth, whose deepest part pulls hardest", (): void => {
    const upper: readonly Corner[] = [[-0.2, 0.3], [0.2, 0.3]];
    const shaped = (...outline: readonly (readonly [x: number, z: number])[]): typeof cloth =>
      ({ ...cloth, outline: outline.map(([x, z]) => ({ x, y: 0, z })) });
    for (const [form, derived] of [
      [shaped([-0.2, 0.3], [0, 0], [0.2, 0.3]), false],
      [shaped([-0.2, 0.3], [-0.2, 0], [0.2, 0.3]), false],
      [shaped([-0.2, 0.3], [-0.2, 0.1], [0.2, 0], [0.2, 0.3]), false],
      [shaped([-0.2, 0.3], [-0.2, 0], [0.19, 0], [0.2, 0.3]), false],
      // A corner within a side leaves the rectangle as it is.
      [shaped([-0.2, 0.3], [-0.2, 0], [0, 0], [0.2, 0], [0.2, 0.3]), true],
    ] as const)
      expectHold(holdOf(upper, false, UP, form), 0.4, 0.4, derived);
  });

  test("projects the mass centre from the clipped interval origin, including loads nearest an edge", () => {
    const corners = [{ x: -0.2, y: 0, z: 0 }, { x: -0.1, y: 0, z: 0 }];
    const triangle = { ...cloth, outline: cloth.outline.slice(0, 3), area: 0.06 };
    const bare = sheetHold(triangle, corners, false, UP);
    assert.ok(bare?.centre !== undefined && nclose(bare.centre, 0.8 / 3, 1e-12));
    const bounded = sheetHold(triangle, corners, false, UP, null);
    assert.equal(bounded?.breadth, bare.breadth);
    assert.equal(bounded?.centre, undefined);
    // The nearest point to the left upper corner on the diagonal has projection 0.4 * 0.3² / (0.4² + 0.3²).
    const placed = [
      { mass: 2, place: { x: -0.2, y: 0.3, z: 0.08 } },
      { mass: 1, place: { x: 0.6, y: 0.1, z: 0 } },
    ];
    const loaded = sheetHold(triangle, corners, false, UP, { spread: 3, placed });
    assert.ok(loaded?.centre !== undefined && nclose(loaded.centre, (0.8 + 2 * 0.144 + 0.4) / 6, 1e-12));
    assert.deepEqual(sheetHold(triangle, [...corners].reverse(), false, UP, { spread: 3, placed }), loaded);
    assert.equal(sheetHold(triangle, corners, false, UP, { spread: 3, placed: [{ mass: 1, place: null }] })?.centre, undefined);
    const full = [corners[0]!, { x: 0.2, y: 0, z: 0 }];
    assert.equal(sheetHold(cloth, full, false, UP, { spread: 3, placed })?.centre, undefined);
    assert.equal(sheetHold(cloth, corners, true, UP)?.centre, undefined);
    assert.equal(sheetHold(cloth, corners.slice(0, 1), false, UP)?.centre, undefined);
    assert.equal(sheetHold(cloth, corners, false, cloth.along)?.centre, undefined);
  });

  test("is measured across the pull at a point", (): void => {
    expectHold(holdOf([[0, 0.3]]), 0, 0.4, false);
    expectHold(holdOf([[0.2, 0.15]]), 0, 0.3, false);
    // Across the diagonal the sheet measures 0.4 * 0.6 + 0.3 * 0.8.
    expectHold(holdOf([[0.2, 0.3]]), 0, 0.48, false);
    // Nothing pulls to a side at a point in the middle.
    expectHold(holdOf([[0, 0.15]]), 0, 0.3, false);
  });

  test("is measured across the pull at a patch, as far as the patch lies on the sheet", (): void => {
    const patch = (left: number, right: number, low: number, high: number): readonly Corner[] =>
      [[left, low], [right, low], [right, high], [left, high]];
    expectHold(holdOf(patch(-0.05, 0.05, 0.28, 0.32), true), 0.1, 0.4, false);
    expectHold(holdOf(patch(-1, 1, 0.28, 0.32), true), 0.4, 0.4, false);
    // At an upright side the pull is level, so the patch stands upright across it.
    expectHold(holdOf(patch(0.18, 0.22, 0.1, 0.2), true), 0, 0.3, false);
    assert.equal(holdOf(patch(-0.05, 0.05, 0.1, 0.2), true), null);
    assert.equal(holdOf(patch(-0.05, 0.05, 0.31, 0.32), true), null);
    // One that only meets a side or a corner from outside holds the part it meets, also where rounding puts it beside.
    for (const beside of [0, 1e-15]) {
      expectHold(holdOf(patch(-0.05, 0.05, 0.3 + beside, 0.32), true), 0.1, 0.4, false);
      expectHold(holdOf(patch(0.2 + beside, 0.22, 0.1, 0.2), true), 0, 0.3, false);
      expectHold(holdOf(patch(0.2 + beside, 0.22, 0.3 + beside, 0.32), true), 0, 0.48, false);
    }
    assert.equal(holdOf(patch(-0.05, 0.05, 0.3 + 1e-13, 0.32), true), null);
  });

  test("is unknown on a curved, a closed and a missed line", (): void => {
    assert.equal(holdOf([[-0.2, 0.3], [0, 0.29], [0.2, 0.3]]), null);
    assert.equal(holdOf([[-0.1, 0.1], [0.1, 0.1], [0.1, 0.2], [-0.1, 0.2]]), null);
    assert.equal(holdOf([[-0.2, 0.31], [0.2, 0.31]]), null);
  });

  test("is a point under the least measure of a sheet that nothing holds", (): void => {
    expectHold(holdOf([]), 0, 0.3, false);
    // An equilateral triangle is narrowest over its height.
    const triangle = { ...cloth, outline: [[0, 0], [1, 0], [0.5, Math.sqrt(3) / 2]].map(([x, z]) => ({ x: x!, y: 0, z: z! })) };
    expectHold(sheetHold(triangle, [], false, UP), 0, Math.sqrt(3) / 2, false);
  });
});
