import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySheetMeshOperations,
} from "../../index";

type IHold = readonly IAutoMovieVector3[];

/** A sheet of 0.8 m along `x` by 0.6 m along `z` about the origin, times a scale. */
const flatForm = (scale: number = 1): AutoMovieGeometrySheetMeshOperations.ISheetForm => ({
  origin: { x: 0, y: 0, z: 0 },
  along: { x: 1, y: 0, z: 0 },
  across: { x: 0, y: 0, z: 1 },
  thickness: 0.002 * scale,
  area: 0.48 * scale * scale,
  outline: [
    [-0.4, -0.3],
    [0.4, -0.3],
    [0.4, 0.3],
    [-0.4, 0.3],
  ].map(([x, z]): IAutoMovieVector3 => ({ x: x! * scale, y: 0, z: z! * scale })),
});

/** An upright wall 0.5 m high from one place on the floor to another. */
const wallForm = (
  from: readonly [number, number],
  to: readonly [number, number],
): AutoMovieGeometrySheetMeshOperations.ISheetForm => {
  const long: number = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return {
    origin: { x: from[0], y: 0, z: from[1] },
    along: { x: 0, y: 1, z: 0 },
    across: { x: (to[0] - from[0]) / long, y: 0, z: (to[1] - from[1]) / long },
    thickness: 0.004,
    area: 0.5 * long,
    outline: [
      { x: 0, y: 0, z: 0 },
      { x: 0.5, y: 0, z: 0 },
      { x: 0.5, y: 0, z: long },
      { x: 0, y: 0, z: long },
    ],
  };
};

/** Width of the clamp: the side of the largest form over 2^18. */
const widthOf = (area: number): number => Math.sqrt(area) / 262144;

const minus = (a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 => ({
  x: a.x - b.x,
  y: a.y - b.y,
  z: a.z - b.z,
});
const dot = (a: IAutoMovieVector3, b: IAutoMovieVector3): number =>
  a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const lengthOf = (a: IAutoMovieVector3): number => Math.sqrt(dot(a, a));

test("a diameter request counts diagonals on flat, sloping and clamped joined panels", () => {
  const flat = flatForm();
  const sloping = {
    ...flat,
    outline: flat.outline.map(({ x, y, z }) => ({ x: x + z, y, z })),
  };
  const walls = [wallForm([-0.25, 0], [0.25, 0]), wallForm([0.25, 0], [0.25, 0.5])];
  const hem = [{ x: 0.25, y: 0, z: 0 }, { x: 0.25, y: 0.5, z: 0 }];
  const across = [{ x: -0.4, y: 0, z: 0.05 }, { x: 0.4, y: 0, z: 0.05 }];
  const lay = AutoMovieGeometrySheetMeshOperations.layHeldSheet;
  const estimated = lay([flat], 0.25, [])!;
  assert.equal(estimated.diameter, undefined);
  // Four by three cells, each 0.2 m square, have diagonals longer than 0.25 m.
  assert.equal(estimated.points.length, 20);
  assert.ok(lengthOf(minus(estimated.points[0]!, estimated.points[6]!)) > 0.25);
  for (const [forms, holds, limit] of [
    [[flat], [], 0.25],
    [[sloping], [], 0.25],
    [[flat], [across], 0.25],
    [walls, [hem], 0.3],
  ] as const) {
    const laid = lay(forms, limit, holds, "diameter");
    assert.ok(laid !== null && laid !== "capacity");
    inspect(laid);
    if (holds.length) assert.ok(laid.held[0]!.length > 2);
    let measured: number = 0;
    for (const { triangles } of laid.pieces)
      for (let i = 0; i < triangles.length; ++i) {
        const next = i % 3 === 2 ? i - 2 : i + 1;
        measured = Math.max(measured, lengthOf(minus(
          laid.points[triangles[i]!]!, laid.points[triangles[next]!]!,
        )));
      }
    assert.ok(laid.diameter !== undefined && laid.diameter <= limit);
    assert.ok(laid.diameter >= measured);
    assert.ok(laid.diameter <= measured * (1 + 10 * Number.EPSILON));
  }
});

test("a diameter request distinguishes adjacent limits even when spacing rounds to a whole row", () => {
  const form = {
    ...flatForm(), area: 1,
    outline: flatForm().outline.map(({ x, z }) => ({ x: Math.sign(x) / 2, y: 0, z: Math.sign(z) / 2 })),
  };
  const lay = AutoMovieGeometrySheetMeshOperations.layHeldSheet;
  const above = Math.SQRT2;
  const below = above - Number.EPSILON;
  for (const limit of [above, below]) {
    const laid = lay([form], limit, [], "diameter");
    assert.ok(laid !== null && laid !== "capacity" && laid.diameter !== undefined);
    assert.equal(laid.points.length, 4);
    assert.equal(laid.diameter <= limit, limit === above);
  }
  assert.equal(lay([form], 1e-9, [], "diameter"), "capacity");
  assert.equal(lay([form, form], 1e-9, [], "diameter"), "capacity");
  const walls = [wallForm([0, 0], [0.5, 0]), wallForm([0.5, 0], [0.5, 0.5])];
  const equal = lay(walls, 0.5, [], "diameter");
  assert.ok(equal !== null && equal !== "capacity");
  assert.equal(equal.diameter, 0.5);
  // The perimeter needs ten billion slots even though the area requires
  // fewer than a billion. No bisection should be attempted.
  const narrow = walls.map((wall) => ({
    ...wall, thickness: 1e-14, area: 5e-13,
    outline: wall.outline.map(({ x, y, z }) => ({ x: x * 2e-12, y, z })),
  }));
  assert.equal(lay(narrow, 2e-10, [], "diameter"), "capacity");
  const far = { ...form, origin: { x: 1e18, y: 0, z: 0 } };
  assert.equal(lay([far], 1, [], "diameter"), "capacity");
});

interface ICell {
  readonly corners: readonly number[];
  readonly area: number;
  /** Height over the longest side, which is the least of the three. */
  readonly height: number;
}

/**
 * Check that the mesh is one oriented surface that covers its forms once, and that every triangle too
 * low to be a cell is held whole. Then no narrow triangle is left to be solved.
 */
const inspect = (
  { points, pieces, held }: AutoMovieGeometrySheetMeshOperations.IHeldSheetSurface,
  scale: number = 1,
): readonly ICell[] => {
  const fixed: ReadonlySet<number> = new Set(held.flat());
  const directed: Set<string> = new Set();
  const cells: ICell[] = [];
  for (const { form, triangles } of pieces) {
    let sum: number = 0;
    const turns: Set<number> = new Set();
    for (let at: number = 0; at < triangles.length; at += 3) {
      const corners: readonly number[] = [...triangles.slice(at, at + 3)];
      const [a, b, c]: readonly IAutoMovieVector3[] = corners.map((one) => points[one]!);
      const normal: IAutoMovieVector3 = cross(minus(b!, a!), minus(c!, a!));
      const area: number = lengthOf(normal) / 2;
      turns.add(Math.sign(dot(normal, cross(form.across, form.along))));
      sum += area;
      const longest: number = Math.max(
        lengthOf(minus(b!, a!)),
        lengthOf(minus(c!, b!)),
        lengthOf(minus(a!, c!)),
      );
      cells.push({ corners, area, height: (2 * area) / longest });
      for (const side of [0, 1, 2]) {
        const key: string = `${corners[side]},${corners[(side + 1) % 3]}`;
        assert.ok(!directed.has(key), `the edge ${key} runs twice in one direction`);
        directed.add(key);
      }
    }
    assert.equal(turns.size, 1);
    assert.ok(!turns.has(0));
    assert.ok(Math.abs(sum - form.area) < 1e-9 * scale * scale);
  }
  const used: ReadonlySet<number> = new Set(cells.flatMap(({ corners }) => corners));
  assert.equal(used.size, points.length);
  for (const { corners, height } of cells)
    if (height < 1e-4 * scale)
      assert.ok(corners.every((one) => fixed.has(one)), `${corners.join()} is ${height} high`);
  return cells;
};

const isHeld = (surface: AutoMovieGeometrySheetMeshOperations.IHeldSheetSurface): ((cell: ICell) => boolean) => {
  const fixed: ReadonlySet<number> = new Set(surface.held.flat());
  return ({ corners }) => corners.every((one) => fixed.has(one));
};

/** Check that the points of one hold lie on its line within the clamp and reach both of its ends. */
const follow = (
  { points, held }: AutoMovieGeometrySheetMeshOperations.IHeldSheetSurface,
  [from, to]: IHold,
  width: number,
  index: number = 0,
): void => {
  const long: number = lengthOf(minus(to!, from!));
  const alongs: readonly number[] = held[index]!.map((one: number): number => {
    const arm: IAutoMovieVector3 = minus(points[one]!, from!);
    const along: number = dot(arm, minus(to!, from!)) / long;
    const beside: number = Math.sqrt(Math.max(0, dot(arm, arm) - along * along));
    // A point within four widths counts as on the line, and its double lies one further.
    assert.ok(beside < 5.01 * width, `${beside} beside the line`);
    return along;
  });
  assert.ok(Math.abs(Math.min(...alongs)) < 4.01 * width);
  assert.ok(Math.abs(Math.max(...alongs) - long) < 4.01 * width);
};

describe("layHeldSheet", (): void => {
  test("a hold along a whole hem holds the hem and a row beside it, and frees the next row of cells", (): void => {
    for (const scale of [1e-3, 1, 1e3])
      for (const outside of [0, 1e-15, 1e-9]) {
        const width: number = widthOf(0.48 * scale * scale);
        const hold: IHold = [
          { x: -0.4 * scale, y: 0, z: (-0.3 - outside) * scale },
          { x: 0.4 * scale, y: 0, z: (-0.3 - outside) * scale },
        ];
        const surface = AutoMovieGeometrySheetMeshOperations.layHeldSheet([flatForm(scale)], 0.25 * scale, [hold])!;
        const cells = inspect(surface, scale);
        // Four columns and three rows give 20 points and 24 triangles. The three points inside the hem
        // are doubled, and the row between has two triangles for each of them.
        assert.equal(surface.points.length, 23);
        assert.equal(cells.length, 30);
        assert.deepEqual(surface.held, [[0, 1, 2, 3, 4, 20, 21, 22]]);
        for (const one of [20, 21, 22])
          assert.ok(Math.abs(surface.points[one]!.z / scale + 0.3 - width / scale) < 1e-12);
        // Between the parallel middles 0.4 m long lies a strip, and each end of 0.2 m is half of one.
        const clamped = cells.filter(isHeld(surface));
        assert.equal(clamped.length, 6);
        const area: number = clamped.reduce((sum, one) => sum + one.area, 0);
        assert.ok(Math.abs(area / (0.6 * scale * width) - 1) < 1e-6);
      }
  });

  test("a hold across the whole sheet gets a row or a column and leaves the steps equal on either side", (): void => {
    const width: number = widthOf(0.48);
    const level: IHold = [{ x: -0.4, y: 0, z: 0.05 }, { x: 0.4, y: 0, z: 0.05 }];
    const across = AutoMovieGeometrySheetMeshOperations.layHeldSheet([flatForm()], 0.25, [level])!;
    inspect(across);
    follow(across, level, width);
    // Two steps of 0.175 m below the line and one of 0.25 m above it, with five points in each row.
    assert.equal(across.points.length, 23);
    assert.equal(across.held[0]!.length, 8);
    assert.deepEqual(
      [0, 5, 10, 15].map((one) => Math.round(across.points[one]!.z * 1e9) / 1e9),
      [-0.3, -0.125, 0.05, 0.3],
    );

    const upright: IHold = [{ x: 0.05, y: 0, z: -0.3 }, { x: 0.05, y: 0, z: 0.3 }];
    const along = AutoMovieGeometrySheetMeshOperations.layHeldSheet([flatForm()], 0.25, [upright])!;
    inspect(along);
    follow(along, upright, width);
    // Two columns on either side again, and a line of four points of which two lie inside.
    assert.equal(along.points.length, 22);
    assert.equal(along.held[0]!.length, 6);
    assert.deepEqual(
      [0, 1, 2, 3, 4].map((one) => Math.round(along.points[one]!.x * 1e9) / 1e9),
      [-0.4, -0.175, 0.05, 0.225, 0.4],
    );
  });

  test("short, angled and inner holds end where they end, and leave no narrow triangle to solve", (): void => {
    for (const scale of [1e-3, 1, 1e3])
      for (const [x0, z0, x1, z1] of [
        [-0.13, -0.3, 0.17, -0.3],
        [-0.4, -0.3, 0.05, -0.3],
        [-0.13, 0.03, 0.17, 0.03],
        [-0.25, -0.15, 0.2, 0.2],
        [-0.4, -0.22, 0.4, 0.17],
        [-0.4, 0.3, 0.4, -0.3],
        [0.01, 0.02, 0.05, 0.03],
      ]) {
        const hold: IHold = [
          { x: x0! * scale, y: 0, z: z0! * scale },
          { x: x1! * scale, y: 0, z: z1! * scale },
        ];
        const surface = AutoMovieGeometrySheetMeshOperations.layHeldSheet([flatForm(scale)], 0.25 * scale, [hold])!;
        const cells = inspect(surface, scale);
        const width: number = widthOf(0.48 * scale * scale);
        follow(surface, hold, width);
        const area: number = cells
          .filter(isHeld(surface))
          .reduce((sum, one) => sum + one.area, 0);
        assert.ok(area > 0);
        assert.ok(area < 1.001 * width * lengthOf(minus(hold[1]!, hold[0]!)));
      }
  });

  test("a turned and moved sheet holds as many points as one at rest", (): void => {
    const position: IAutoMovieVector3 = { x: 3, y: -2, z: 5 };
    for (const rotation of [
      { x: 0.6, y: 0, z: 0, w: 0.8 },
      { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
      { x: 0.48, y: 0.36, z: -0.64, w: 0.48 },
    ]) {
      const turn = (one: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieGeometryQuaternion.rotateVector(rotation, one);
      const place = (x: number, z: number): IAutoMovieVector3 => {
        const arm: IAutoMovieVector3 = turn({ x, y: 0, z });
        return { x: position.x + arm.x, y: position.y + arm.y, z: position.z + arm.z };
      };
      const rest: AutoMovieGeometrySheetMeshOperations.ISheetForm = flatForm();
      const hold: IHold = [place(-0.4, -0.3), place(0.4, -0.3)];
      const surface = AutoMovieGeometrySheetMeshOperations.layHeldSheet(
        [{ ...rest, origin: position, along: turn(rest.along), across: turn(rest.across) }],
        0.25,
        [hold],
      )!;
      inspect(surface);
      follow(surface, hold, widthOf(0.48));
      assert.deepEqual(surface.held, [[0, 1, 2, 3, 4, 20, 21, 22]]);
    }
  });

  test("holds that share an edge or a point keep one clamp on it", (): void => {
    const hem: IHold = [{ x: -0.4, y: 0, z: -0.3 }, { x: 0.4, y: 0, z: -0.3 }];
    const side: IHold = [{ x: -0.4, y: 0, z: -0.3 }, { x: -0.4, y: 0, z: 0.3 }];
    const twice = AutoMovieGeometrySheetMeshOperations.layHeldSheet([flatForm()], 0.25, [hem, hem])!;
    inspect(twice);
    assert.equal(twice.points.length, 23);
    assert.deepEqual(twice.held[1], twice.held[0]);

    // Two of the four points on the side are doubled besides the three on the hem.
    const corner = AutoMovieGeometrySheetMeshOperations.layHeldSheet([flatForm()], 0.25, [hem, side])!;
    inspect(corner);
    assert.equal(corner.points.length, 25);
    assert.deepEqual(corner.held.map(({ length }) => length), [8, 6]);
    assert.deepEqual(corner.held[0]!.filter((one) => corner.held[1]!.includes(one)), [0]);

    // Lines that cross inside the sheet meet in one point, which stays single.
    const crossing: readonly IHold[] = [
      [{ x: -0.3, y: 0, z: 0.02 }, { x: 0.3, y: 0, z: 0.02 }],
      [{ x: 0.03, y: 0, z: -0.2 }, { x: 0.03, y: 0, z: 0.2 }],
    ];
    const crossed = AutoMovieGeometrySheetMeshOperations.layHeldSheet([flatForm()], 0.25, crossing)!;
    inspect(crossed);
    for (const [index, hold] of crossing.entries())
      follow(crossed, hold, widthOf(0.48), index);
    assert.equal(crossed.held[0]!.filter((one) => crossed.held[1]!.includes(one)).length, 1);
  });

  test("joined walls keep a hem, a seam and an inner line where they are, and no cells of the next wall", (): void => {
    const walls: readonly AutoMovieGeometrySheetMeshOperations.ISheetForm[] = [
      wallForm([-0.25, 0], [0.25, 0]),
      wallForm([0.25, 0], [0.25, 0.5]),
    ];
    const width: number = widthOf(0.25);
    const bare: number = AutoMovieGeometrySheetMeshOperations.laySheetSurface(walls, 0.3)!.points.length;
    // Each side is 0.5 m long, so its middle is the one point inside it that is doubled.
    for (const hold of [
      [{ x: -0.25, y: 0, z: 0 }, { x: 0.25, y: 0, z: 0 }],
      [{ x: 0.25, y: 0, z: 0 }, { x: 0.25, y: 0.5, z: 0 }],
    ]) {
      const surface = AutoMovieGeometrySheetMeshOperations.layHeldSheet(walls, 0.3, [hold])!;
      inspect(surface);
      follow(surface, hold, width);
      assert.equal(surface.points.length, bare + 1);
      assert.equal(surface.held[0]!.length, 4);
    }
    for (const hold of [
      [{ x: -0.1, y: 0, z: 0 }, { x: 0.12, y: 0, z: 0 }],
      [{ x: -0.1, y: 0.2, z: 0 }, { x: 0.1, y: 0.2, z: 0 }],
      [{ x: 0.25, y: 0.1, z: 0.1 }, { x: 0.25, y: 0.35, z: 0.4 }],
    ]) {
      const surface = AutoMovieGeometrySheetMeshOperations.layHeldSheet(walls, 0.3, [hold])!;
      inspect(surface);
      follow(surface, hold, width);
      for (const { triangles } of surface.pieces)
        for (let at: number = 0; at < triangles.length; ++at) {
          const next: number = at % 3 === 2 ? at - 2 : at + 1;
          const edge: IAutoMovieVector3 = minus(
            surface.points[triangles[at]!]!,
            surface.points[triangles[next]!]!,
          );
          assert.ok(lengthOf(edge) < 0.3 + 2 * width);
        }
    }

    // A level plate at the foot meets each wall in its hem: five points, of which two are inside one.
    const ring = AutoMovieGeometrySheetMeshOperations.layHeldSheet(walls, 0.3, [
      [{ x: -0.25, y: 0, z: 0 }, { x: 0.25, y: 0, z: 0 }, { x: 0.25, y: 0, z: 0.5 }],
    ])!;
    inspect(ring);
    assert.equal(ring.points.length, bare + 2);
    assert.equal(ring.held[0]!.length, 7);
    assert.ok(ring.held[0]!.every((one) => ring.points[one]!.y < 1.01 * width));
  });

  test("points, areas and no hold at all leave the mesh as laySheetSurface lays it and hold as heldPoints does", (): void => {
    const form: AutoMovieGeometrySheetMeshOperations.ISheetForm = flatForm();
    const plain = AutoMovieGeometrySheetMeshOperations.laySheetSurface([form], 0.25)!;
    const holds: readonly IHold[] = [
      [{ x: 0.1, y: 0, z: 0.1 }],
      [{ x: 9, y: 0, z: 9 }],
      [
        { x: -0.1, y: 0, z: -0.1 },
        { x: 0.1, y: 0, z: -0.1 },
        { x: 0.1, y: 0, z: 0.1 },
        { x: -0.1, y: 0, z: 0.1 },
      ],
      // A line beside the sheet falls back to the nearest points too.
      [{ x: 0.5, y: 0, z: -0.3 }, { x: 1, y: 0, z: -0.3 }],
    ];
    assert.deepEqual(AutoMovieGeometrySheetMeshOperations.layHeldSheet([form], 0.25, []), { ...plain, held: [] });
    assert.deepEqual(AutoMovieGeometrySheetMeshOperations.layHeldSheet([form], 0.25, holds), {
      ...plain,
      held: holds.map((hold) => AutoMovieGeometrySheetMeshOperations.heldPoints(plain, hold)),
    });
    assert.equal(AutoMovieGeometrySheetMeshOperations.layHeldSheet([], 0.25, []), null);
    assert.equal(
      AutoMovieGeometrySheetMeshOperations.layHeldSheet([wallForm([0, 0], [0.5, 0]), wallForm([5, 5], [5, 6])], 0.3, []),
      null,
    );
  });
});
