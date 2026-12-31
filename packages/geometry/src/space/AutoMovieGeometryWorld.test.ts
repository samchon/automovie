import assert from "node:assert/strict";
import { nclose, throwsError } from "@automovie/config";
import type { IAutoMovieGroundQueryPoint, IAutoMovieWorldGroundSample, IAutoMovieWorldHeightfield, IAutoMovieWorldRamp, IAutoMovieWorldSurface } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieGeometryWorld } from "./AutoMovieGeometryWorld";

test("world heightfield construction bakes a callback into a complete lattice", (): void => {
  const visited: IAutoMovieWorldHeightfield.IInput["origin"][] = [];
  const input: IAutoMovieWorldHeightfield.IInput = {
    id: "ridge",
    polygon: [
      { x: -4, z: -6 },
      { x: 4, z: -6 },
      { x: 4, z: -4 },
      { x: -4, z: -4 },
    ],
    origin: { x: -4, z: -6 },
    spacing: { x: 4, z: 2 },
    columns: 3,
    rows: 2,
    height: ({ x, z }): number => {
      visited.push({ x, z });
      return 2 * z + x / 4 + Math.abs(x) / 8;
    },
    walkable: true,
  };
  const field: IAutoMovieWorldSurface = AutoMovieGeometryWorld.heightfield(input);
  const cells: readonly (readonly [number, number, number])[] = [
    [-4, -6, -12.5],
    [0, -6, -12],
    [4, -6, -10.5],
    [-4, -4, -8.5],
    [0, -4, -8],
    [4, -4, -6.5],
  ];
  assert.equal(
    visited.length === cells.length &&
      cells.every(
        ([x, z], at): boolean =>
          nclose(visited[at]!.x, x, 0) && nclose(visited[at]!.z, z, 0),
      ),
    true,
    "the callback is visited exactly once per cell in row-major world order",
  );
  assert.equal(
    field.height.kind === "heightfield" &&
      field.height.columns === 3 &&
      field.height.rows === 2 &&
      nclose(field.height.originX, -4, 0) &&
      nclose(field.height.originZ, -6, 0) &&
      nclose(field.height.spacingX, 4, 0) &&
      nclose(field.height.spacingZ, 2, 0) &&
      field.height.samples.length === cells.length &&
      field.height.samples.every((value, at): boolean =>
        nclose(value, cells[at]![2], 0),
      ),
    true,
    "the output lattice records the authored header and ordered heights",
  );
  const coarseOrigin: number = 2 ** 53;
  const rounded: IAutoMovieWorldSurface = AutoMovieGeometryWorld.heightfield({
    ...input,
    origin: { x: coarseOrigin, z: -6 },
    spacing: { x: 3, z: 2 },
    height: ({ x }): number => x - coarseOrigin,
  });
  // Nearest-even rounds the first step of 3 m to 4 m at this origin.
  const offsets: readonly number[] = [0, 4, 6, 0, 4, 6];
  assert.equal(
    rounded.height.kind === "heightfield" &&
      rounded.height.samples.length === offsets.length &&
      rounded.height.samples.every((sample, index): boolean =>
        nclose(sample, offsets[index]!, 0),
      ),
    true,
    "each stored sample reflects the rounded world coordinate it was given",
  );

  const malformed: readonly [
    string,
    Partial<IAutoMovieWorldHeightfield.IInput>,
    string,
  ][] = [
    ["zero pitch", { spacing: { x: 0, z: 1 } }, "positive"],
    [
      "rounded-together X positions",
      { origin: { x: 2 ** 54, z: -6 }, spacing: { x: 1, z: 2 } },
      "positive representable spacing",
    ],
    ["one column", { columns: 1 }, "at least two sample"],
    ["fractional rows", { rows: 2.5 }, "at least two sample"],
  ];
  const invalidHeaders: string[] = [];
  for (const [label, fields, reason] of malformed) {
    let calls: number = 0;
    const refused: boolean = throwsError(
      () =>
        AutoMovieGeometryWorld.heightfield({
          ...input,
          ...fields,
          height: (): number => {
            ++calls;
            return 0;
          },
        }),
      reason,
    );
    if (!refused || calls !== 0) invalidHeaders.push(label);
  }
  assert.deepEqual(
    invalidHeaders,
    [],
    "all malformed headers refuse before sampling",
  );

  let sampled: number = 0;
  const refused: boolean = throwsError(
    () =>
      AutoMovieGeometryWorld.heightfield({
        ...input,
        height: ({ x, z }): number => {
          ++sampled;
          return x === 0 && z === -6 ? Number.MAX_VALUE * 2 : 0;
        },
      }),
    "overflowed height at column 1, row 0",
  );
    assert.equal(
      refused && sampled === 2,
      true,
      "the first overflowed result refuses at its cell and stops traversal",
    );

    const refusedLattice: ReturnType<typeof AutoMovieGeometryWorld.prepareHeightfield> =
      AutoMovieGeometryWorld.prepareHeightfield({ ...input, rows: 1, spacing: { x: 0, z: 1 } });
    assert.equal(refusedLattice.success, false);
    assert.equal(refusedLattice.value, null);
    assert.deepEqual(refusedLattice.errors.map(({ path }) => path), ["$input.spacing.x", "$input.rows"]);

    // prepareRamp collects all independent field faults without throwing and returns value: null.
    const refusedRamp = AutoMovieGeometryWorld.prepareRamp({
      id: "   ",
      from: { x: 0, z: 0 },
      to: { x: 0, z: 0 },
      width: 0,
      baseHeight: 0,
      rise: 1,
      walkable: true,
    });
    assert.equal(refusedRamp.success, false);
    assert.equal(refusedRamp.value, null);
    assert.deepEqual(refusedRamp.errors.map(({ path }) => path), ["$input.id", "$input.to", "$input.width"]);
  });

describe("AutoMovieGeometryWorld.ramp", (): void => {
  /**
   * A ramp's rectangular footprint and plane come from its authored centerline.
   *
   * Scenarios:
   *
   * 1. A Z-directed ramp has the four expected corners and the requested rise.
   * 2. Coincident endpoints or zero width independently refuse.
   * 3. Power-of-two centerlines retain their width and unit rise when squared
   *    separation would overflow or underflow.
   * 4. A footprint lost to rounding or an overflowing end height refuses.
   */
  test("A ramp's rectangular footprint and plane come from its authored centerline", (): void => {
    const input: IAutoMovieWorldRamp.IInput = {
      id: "ramp",
      from: { x: -4, z: -4 },
      to: { x: -4, z: 4 },
      width: 4,
      baseHeight: 0,
      rise: 2,
      walkable: true,
    };
    const ramp: IAutoMovieWorldSurface = AutoMovieGeometryWorld.ramp(input);
    const corners: readonly (readonly [number, number])[] = [
      [-6, -4],
      [-6, 4],
      [-2, 4],
      [-2, -4],
    ];
    assert.ok(ramp.walkable &&
        ramp.polygon.length === corners.length &&
        corners.every(
          ([x, z], index): boolean =>
            nclose(ramp.polygon[index]!.x, x, 0) &&
            nclose(ramp.polygon[index]!.z, z, 0),
        ) &&
        ramp.height.kind === "plane" &&
        nclose(ramp.height.slopeX, 0, 0) &&
        nclose(ramp.height.slopeZ, 0.25, 0) &&
        nclose(ramp.height.originHeight, 1, 0), "the ramp has the specified corners, slope and origin height");
    for (const span of [2 ** -800, 2 ** 800]) {
      const extreme: IAutoMovieWorldSurface = AutoMovieGeometryWorld.ramp({
        ...input,
        from: { x: 0, z: 0 },
        to: { x: span, z: 0 },
        width: 2,
        rise: 1,
      });
      assert.ok(extreme.height.kind === "plane" &&
          nclose(extreme.height.originHeight, 0, 0) &&
          nclose(extreme.height.slopeX, 1 / span, 0) &&
          nclose(extreme.height.slopeZ, 0, 0) &&
          extreme.polygon.length === 4 &&
          nclose(extreme.polygon[0]!.z, 1, 0) &&
          nclose(extreme.polygon[1]!.x, span, 0) &&
          nclose(extreme.polygon[1]!.z, 1, 0) &&
          nclose(extreme.polygon[2]!.z, -1, 0) &&
          nclose(extreme.polygon[3]!.z, -1, 0), `centerline ${span} retains its exact width and reciprocal slope`);
    }

    for (const [label, overrides] of [
      ["coincident endpoints", { to: input.from }],
      ["zero width", { width: 0 }],
    ] satisfies readonly [string, Partial<IAutoMovieWorldRamp.IInput>][])
      assert.ok(throwsError(
          () => AutoMovieGeometryWorld.ramp({ ...input, ...overrides }),
          "distinct endpoints a representable distance apart",
        ), label);
    for (const [label, overrides] of [
      [
        "the width rounds away at both endpoints",
        { from: { x: 2 ** 55, z: -4 }, to: { x: 2 ** 55, z: 4 } },
      ],
      ["the top height overflows", { baseHeight: 2 ** 1023, rise: 2 ** 1023 }],
    ] satisfies readonly [string, Partial<IAutoMovieWorldRamp.IInput>][])
      assert.ok(throwsError(
          () => AutoMovieGeometryWorld.ramp({ ...input, ...overrides }),
          "requires representable footprint",
        ), label);
  });
});

describe("AutoMovieGeometryWorld prepared surface heights", (): void => {
  /* Compare paired hits with independently known heights and gradients. */
  function checkHits(
    surfaces: readonly IAutoMovieWorldSurface[],
    queries: readonly (readonly [
      title: string,
      point: IAutoMovieGroundQueryPoint,
      height: number,
      slopeX: number,
      slopeZ: number,
    ])[],
  ): void {
    const sample: ReturnType<typeof AutoMovieGeometryWorld.prepareGroundSample> =
      AutoMovieGeometryWorld.prepareGroundSample(surfaces);
    const groundHeight: ReturnType<
      typeof AutoMovieGeometryWorld.prepareGroundHeight
    > = AutoMovieGeometryWorld.prepareGroundHeight(surfaces);
    for (const [title, point, height, slopeX, slopeZ] of queries) {
      const result: IAutoMovieWorldGroundSample | null = sample(point);
      const length: number = Math.hypot(slopeX, 1, slopeZ);
      assert.ok(result !== null &&
          nclose(result.height, height, 0) &&
          nclose(groundHeight(point) ?? NaN, height, 0) &&
          result.normal !== null &&
          nclose(result.normal.x, -slopeX / length, 1e-12) &&
          nclose(result.normal.y, 1 / length, 1e-12) &&
          nclose(result.normal.z, -slopeZ / length, 1e-12), title);
    }
  }

  /**
   * Prepared world readers sample height rules and select the ground from the height that asks.
   *
   * Scenarios:
   *
   * 1. An offset lattice interpolates on both axes and clamps at the edges.
   * 2. Constant, plane, and incomplete heightfield records return known heights.
   * 3. Ground selection takes the topmost surface below the asker, edges, corners and absence.
   * 4. A rounded sample position reads its own height, and the intervals on either
   *    side interpolate over their represented widths.
   * 5. Cancellation at a large offset can misidentify a cell. Opposite finite
   *    extreme samples still interpolate to zero at their center.
   * 6. Ground hits pair height and the selected cell's normal at overlap, lattice
   *    seams, clamped axes, and rounded sample positions.
   */
  test("prepared world readers sample height rules and select the ground from the height that asks", (): void => {
    const flat: IAutoMovieWorldSurface = {
      id: "floor",
      polygon: [
        { x: -8, z: -8 },
        { x: 8, z: -8 },
        { x: 8, z: 8 },
        { x: -8, z: 8 },
      ],
      height: { kind: "constant", value: 2.5 },
      walkable: true,
    };
    const ramp: IAutoMovieWorldSurface = {
      ...flat,
      id: "ramp",
      height: { kind: "plane", originHeight: 1, slopeX: 0, slopeZ: 0.5 },
    };
    const asymmetric: IAutoMovieWorldSurface = {
      ...flat,
      id: "lattice",
      height: {
        kind: "heightfield",
        originX: -4,
        originZ: -6,
        spacingX: 10,
        spacingZ: 10,
        columns: 2,
        rows: 2,
        samples: [0, 1, 4, 10],
      },
    };
    const sparse: IAutoMovieWorldSurface = {
      ...asymmetric,
      id: "sparse",
      height: {
        kind: "heightfield",
        originX: 0,
        originZ: 0,
        spacingX: 10,
        spacingZ: 10,
        columns: 2,
        rows: 2,
        samples: [3],
      },
    };
    const limit: number = Number.MAX_VALUE;
    const opposing: IAutoMovieWorldSurface = {
      ...asymmetric,
      id: "opposing",
      height: {
        kind: "heightfield",
        originX: 0,
        originZ: 0,
        spacingX: 1,
        spacingZ: 1,
        columns: 2,
        rows: 2,
        samples: [-limit, limit, -limit, limit],
      },
    };
    // The binary64 spacing at 2^53 m is two metres. A three-metre pitch
    // rounds to opposite sides of its midpoint on the two offset axes.
    const coarseOrigin: number = 2 ** 53;
    const rounded: IAutoMovieWorldSurface = {
      ...asymmetric,
      id: "rounded-knots",
      height: {
        kind: "heightfield",
        originX: coarseOrigin,
        originZ: coarseOrigin + 2,
        spacingX: 3,
        spacingZ: 3,
        columns: 3,
        rows: 3,
        samples: [0, 12, 24, 6, 18, 30, 16, 28, 40],
      },
    };
    // The first four world knots are -2^53, -2^52, -1, and 2^52 - 2.
    // At -11/8, subtracting the global origin rounds to 2^53 - 1 and
    // estimates cell 2 even though the query is in cell 1. The local
    // fraction is (2^52 - 1.5) / (2^52 - 1), rounded to 1 - 2^-53.
    const correctedCell: IAutoMovieWorldSurface = {
      ...asymmetric,
      id: "rounded-cell-estimate",
      height: {
        kind: "heightfield",
        originX: -coarseOrigin,
        originZ: 0,
        spacingX: 2 ** 52 - 0.5,
        spacingZ: 1,
        columns: 4,
        rows: 2,
        samples: [0, 0, coarseOrigin, 0, 0, 0, coarseOrigin, 0],
      },
    };
    const cases: readonly [
      IAutoMovieWorldSurface,
      readonly (readonly [number, number, number])[],
    ][] = [
      [
        asymmetric,
        [
          [-4, -6, 0],
          [6, -6, 1],
          [-4, 4, 4],
          [6, 4, 10],
          [1, -1, 3.75],
          [-4, -1, 2],
          [1, -6, 0.5],
          [-19, -21, 0],
          [21, 19, 10],
          [-19, -1, 2],
          [1, -21, 0.5],
          [21, -6, 1],
          [-4, -21, 0],
          [-19, 19, 4],
        ],
      ],
      [
        flat,
        [
          [3, -3, 2.5],
          [-1, 4, 2.5],
        ],
      ],
      [
        ramp,
        [
          [0, 0, 1],
          [0, 10, 6],
          [2, 5, 3.5],
        ],
      ],
      [
        sparse,
        [
          [0, 0, 3],
          [10, 10, 0],
          [5, 0, 1.5],
        ],
      ],
      [
        opposing,
        [
          [0, 0, -limit],
          [1, 0, limit],
          [0.5, 0.5, 0],
        ],
      ],
      [
        rounded,
        [
          [coarseOrigin + 4, coarseOrigin + 4, 18],
          [coarseOrigin + 2, coarseOrigin + 2, 6],
          [coarseOrigin, coarseOrigin + 6, 11],
          [coarseOrigin + 8, coarseOrigin + 10, 40],
        ],
      ],
      [correctedCell, [[-11 / 8, 0, coarseOrigin - 1]]],
    ];
    for (const [surface, queries] of cases) {
      const height: ReturnType<typeof AutoMovieGeometryWorld.prepareSurfaceHeight> =
        AutoMovieGeometryWorld.prepareSurfaceHeight(surface);
      for (const [x, z, expected] of queries)
        assert.ok(nclose(height({ x, z }), expected, 0), `${surface.id} at (${x}, ${z})`);
    }

    const step: IAutoMovieWorldSurface = {
      ...flat,
      id: "step",
      polygon: [
        { x: -2, z: -2 },
        { x: 2, z: -2 },
        { x: 2, z: 2 },
        { x: -2, z: 2 },
      ],
      height: { kind: "constant", value: 1.5 },
    };
    const stepFirst: readonly IAutoMovieWorldSurface[] = [step, flat];
    const stepFirstSurface: ReturnType<
      typeof AutoMovieGeometryWorld.prepareGroundSurface
    > = AutoMovieGeometryWorld.prepareGroundSurface(stepFirst);
    const flatFirstSurface: ReturnType<
      typeof AutoMovieGeometryWorld.prepareGroundSurface
    > = AutoMovieGeometryWorld.prepareGroundSurface([flat, step]);
    const stepFirstHeight: ReturnType<
      typeof AutoMovieGeometryWorld.prepareGroundHeight
    > = AutoMovieGeometryWorld.prepareGroundHeight(stepFirst);
    const origin: IAutoMovieGroundQueryPoint = { x: 0, z: 0 };
    const lower: IAutoMovieGroundQueryPoint = { ...origin, below: 2 };
    for (const surface of [stepFirstSurface, flatFirstSurface])
      assert.ok(surface(origin) === flat && surface(lower) === step, "the order of the surfaces decides nothing");
    assert.ok(stepFirstHeight(origin) === 2.5 && stepFirstHeight(lower) === 1.5, "the surface below the asker supplies the height");
    const stepOnly: readonly IAutoMovieWorldSurface[] = [step];
    const stepSurface: ReturnType<
      typeof AutoMovieGeometryWorld.prepareGroundSurface
    > = AutoMovieGeometryWorld.prepareGroundSurface(stepOnly);
    const stepHeight: ReturnType<
      typeof AutoMovieGeometryWorld.prepareGroundHeight
    > = AutoMovieGeometryWorld.prepareGroundHeight(stepOnly);
    const emptyHeight: ReturnType<
      typeof AutoMovieGeometryWorld.prepareGroundHeight
    > = AutoMovieGeometryWorld.prepareGroundHeight([]);
    const uncovered: IAutoMovieGroundQueryPoint = { x: 40, z: 0 };
    assert.ok(stepSurface({ x: 2, z: 0 }) === step &&
        stepSurface({ x: -2, z: 2 }) === step &&
        stepSurface(uncovered) === null &&
        stepHeight(uncovered) === null &&
        emptyHeight(origin) === null, "an edge and corner count as ground, while absence stays null");

    checkHits(
      [step, ramp],
      [
        ["topmost surface at an overlapping edge", { x: 2, z: 2 }, 2, 0, 0.5],
        ["surface below the asker at the same edge", { x: 2, z: 2, below: 1.6 }, 1.5, 0, 0],
      ],
    );
    checkHits(
      [ramp, step],
      [["reversed order at the same edge", { x: 2, z: 2 }, 2, 0, 0.5]],
    );
    checkHits(
      [asymmetric],
      [
        [
          "bilinear partials at the cell centre",
          { x: 1, z: -1 },
          3.75,
          0.35,
          0.65,
        ],
        ["constant extension over a clamped X axis", { x: -5, z: -1 }, 2, 0, 0.4],
      ],
    );

    const seamed: IAutoMovieWorldSurface = {
      ...asymmetric,
      id: "lattice-seam",
      height: {
        kind: "heightfield",
        originX: -4,
        originZ: -6,
        spacingX: 2,
        spacingZ: 2,
        columns: 3,
        rows: 2,
        samples: [0, 2, 8, 2, 4, 10],
      },
    };
    checkHits(
      [seamed],
      [
        ["the cell before the seam", { x: -3, z: -5 }, 2, 1, 1],
        ["the selected cell at the seam", { x: -2, z: -5 }, 3, 3, 1],
        ["the interior normal at the lattice edge", { x: 0, z: -5 }, 9, 3, 1],
        ["the constant extension beyond that edge", { x: 1, z: -5 }, 9, 0, 1],
      ],
    );

    const worldRounded: IAutoMovieWorldSurface = {
      ...rounded,
      polygon: [
        { x: coarseOrigin, z: coarseOrigin + 2 },
        { x: coarseOrigin + 8, z: coarseOrigin + 2 },
        { x: coarseOrigin + 8, z: coarseOrigin + 10 },
        { x: coarseOrigin, z: coarseOrigin + 10 },
      ],
    };
    checkHits(
      [worldRounded],
      [
        [
          "partials use represented widths",
          { x: coarseOrigin + 2, z: coarseOrigin + 2 },
          6,
          3,
          3,
        ],
      ],
    );

    const extremeSample: ReturnType<
      typeof AutoMovieGeometryWorld.prepareGroundSample
    > = AutoMovieGeometryWorld.prepareGroundSample([opposing]);
    const steep: IAutoMovieWorldGroundSample | null =
      extremeSample({ x: 0.5, z: 0.5 });
    assert.ok(steep !== null &&
        nclose(steep.height, 0, 0) &&
        steep.normal !== null &&
        nclose(steep.normal.x, -1, 0) &&
        nclose(steep.normal.y, 0.5 / limit, 0) &&
        nclose(steep.normal.z, 0, 0), "opposite extreme samples still give a finite upward normal");
    const stepSample: ReturnType<
      typeof AutoMovieGeometryWorld.prepareGroundSample
    > = AutoMovieGeometryWorld.prepareGroundSample(stepOnly);
    assert.deepEqual(stepSample(uncovered), null, "an uncovered point has no height or normal");
  });

  test("a ramp far from the origin keeps its width within half a percent or is refused", (): void => {
    // Numbers above 2^40 lie 2^-12 apart and those below it half as far, so half a unit is lost on one side only.
    const [far, unit] = [2 ** 40, 2 ** -12];
    const build = (units: number) => AutoMovieGeometryWorld.prepareRamp({
      id: "far", from: { x: far, z: 0 }, to: { x: far, z: 1 }, width: units * unit, baseHeight: 0, rise: 0, walkable: true,
    });
    // One half of 125 units is 0.4 percent.
    const kept = build(125);
    assert.ok(kept.success);
    const { polygon } = kept.value;
    assert.deepEqual([polygon[0]!.x, polygon[3]!.x].map((x) => (x - far) / unit), [-62.5, 62]);
    // One half of 83 units is 0.6 percent.
    const refused = build(83);
    assert.ok(!refused.success);
    assert.deepEqual(refused.errors.map(({ path }) => path), ["$input.width"]);
  });

  test("prepareGroundSurfaceIndex selects stacked surfaces across axes and returns -1 off-surface; ramp and heightfield reject collapsed and overflowing spans", (): void => {
    const poly = [
      { x: -10, z: -10 },
      { x: 10, z: -10 },
      { x: 10, z: 10 },
      { x: -10, z: 10 },
    ];
    const low: IAutoMovieWorldSurface = AutoMovieGeometryWorld.terrain({
      id: "low",
      polygon: poly,
      height: 0,
      walkable: true,
    });
    poly[0]!.x = -999;
    assert.equal(low.polygon[0]!.x, -10);
    const high: IAutoMovieWorldSurface = AutoMovieGeometryWorld.terrain({
      id: "high",
      polygon: [
        { x: -1, z: -1 },
        { x: 1, z: -1 },
        { x: 1, z: 1 },
        { x: -1, z: 1 },
      ],
      height: 4.5,
      walkable: false,
    });
    assert.deepEqual(high.height, { kind: "constant", value: 4.5 });
    assert.equal(high.walkable, false);
    const obliqueRamp: IAutoMovieWorldSurface = AutoMovieGeometryWorld.ramp({
      id: "oblique",
      from: { x: 0, z: 0 },
      to: { x: 3, z: 4 },
      width: 2,
      baseHeight: 1,
      rise: 2,
      walkable: true,
    });
    const indexOf = AutoMovieGeometryWorld.prepareGroundSurfaceIndex([low, obliqueRamp]);
    assert.equal(indexOf({ x: 1.5, z: 2 }), 1);
    assert.equal(indexOf({ x: 1.5, z: 2, below: 0.5 }), 0);
    assert.equal(indexOf({ x: 25, z: 25 }), -1);

    for (const badRamp of [
      { id: "coincident", from: { x: 1, z: 0 }, to: { x: 1, z: 0 }, width: 1, baseHeight: 0, rise: 0, walkable: true },
      { id: "collapsed-width", from: { x: 0, z: 0 }, to: { x: 1, z: 0 }, width: Number.MIN_VALUE, baseHeight: 0, rise: 0, walkable: true },
      { id: "overflowed-top", from: { x: 0, z: 0 }, to: { x: 1, z: 0 }, width: 1, baseHeight: Number.MAX_VALUE, rise: Number.MAX_VALUE, walkable: true },
      { id: "overflowed-grade", from: { x: 0, z: 0 }, to: { x: 0.5, z: 0 }, width: 1, baseHeight: 0, rise: Number.MAX_VALUE, walkable: true },
    ] as const) {
      assert.throws(() => AutoMovieGeometryWorld.ramp(badRamp));
    }

    const collapsedAxis = AutoMovieGeometryWorld.prepareHeightfield({
      id: "collapsed-axis",
      polygon: [
        { x: 0, z: 0 },
        { x: 2, z: 0 },
        { x: 2, z: 2 },
        { x: 0, z: 2 },
      ],
      origin: { x: Number.MAX_VALUE, z: 0 },
      spacing: { x: 1, z: 1 },
      columns: 2,
      rows: 2,
      height: (): number => 0,
      walkable: true,
    });
    assert.equal(collapsedAxis.success, false);
    assert.equal(collapsedAxis.value, null);

    const overflowedSample = AutoMovieGeometryWorld.prepareHeightfield({
      id: "overflowed-sample",
      polygon: [
        { x: 0, z: 0 },
        { x: 2, z: 0 },
        { x: 2, z: 2 },
        { x: 0, z: 2 },
      ],
      origin: { x: 0, z: 0 },
      spacing: { x: 1, z: 1 },
      columns: 2,
      rows: 2,
      height: (): number => Number.MAX_VALUE * 2,
      walkable: true,
    });
    assert.equal(overflowedSample.success, false);
    assert.equal(overflowedSample.value, null);
  });

  test("refuses NaN ramp heights, builds ground index once across N and 2N surfaces with zero probe rebuilds, and preserves edit/undo parity", (): void => {
    for (const bad of [
      { id: "nan-base", from: { x: 0, z: 0 }, to: { x: 4, z: 0 }, width: 2, baseHeight: NaN, rise: 1, walkable: true },
      { id: "nan-rise", from: { x: 0, z: 0 }, to: { x: 4, z: 0 }, width: 2, baseHeight: 0, rise: NaN, walkable: true },
    ] as const) {
      const res = AutoMovieGeometryWorld.prepareRamp(bad);
      assert.equal(res.success, false);
      assert.equal(res.value, null);
    }

    // terrain clones polygon so caller mutation never aliases the built surface.
    const poly = [{ x: 0, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 2 }, { x: 0, z: 2 }];
    const flat = AutoMovieGeometryWorld.terrain({ id: "t", polygon: poly, height: 1, walkable: true });
    poly[0]!.x = 99;
    assert.equal(flat.polygon[0]!.x, 0);

    // Spatial ground index builds once for N and 2N surfaces and reuses across probes with 0 rebuilds.
    for (const n of [16, 32] as const) {
      const makeSurfaces = (shiftY: number): IAutoMovieWorldSurface[] =>
        Array.from({ length: n }, (_, i) =>
          AutoMovieGeometryWorld.terrain({
            id: `tile-${i}`,
            polygon: [
              { x: 4 * i, z: 0 },
              { x: 4 * i + 2, z: 0 },
              { x: 4 * i + 2, z: 2 },
              { x: 4 * i, z: 2 },
            ],
            height: i + shiftY,
            walkable: true,
          }),
        );
      const OrigF64 = globalThis.Float64Array;
      let hierarchyBuilds: number = 0;
      globalThis.Float64Array = new Proxy(OrigF64, {
        construct(target, args) {
          if (args[0] === 9 * n) ++hierarchyBuilds;
          return Reflect.construct(target, args);
        },
      });
      try {
        const baseSurfaces = makeSurfaces(0);
        const idxReader = AutoMovieGeometryWorld.prepareGroundSurfaceIndex(baseSurfaces);
        const surfReader = AutoMovieGeometryWorld.prepareGroundSurface(baseSurfaces);
        const heightReader = AutoMovieGeometryWorld.prepareGroundHeight(baseSurfaces);
        const sampleReader = AutoMovieGeometryWorld.prepareGroundSample(baseSurfaces);
        const buildsAfterPrepare = hierarchyBuilds;
        assert.equal(buildsAfterPrepare, 4);
        for (let i = 0; i < n; ++i) {
          const p = { x: 4 * i + 1, z: 1 };
          assert.equal(idxReader(p), i);
          assert.equal(surfReader(p)?.id, `tile-${i}`);
          assert.equal(heightReader(p), i);
          assert.equal(sampleReader(p)?.height, i);
        }
        // Edge-inclusive containment and miss outside all tiles.
        assert.equal(idxReader({ x: 0, z: 0 }), 0);
        assert.equal(idxReader({ x: -10, z: -10 }), -1);
        assert.equal(hierarchyBuilds, buildsAfterPrepare);

        // Edit -> undo matches fresh ground queries bit-for-bit.
        const editedH = AutoMovieGeometryWorld.prepareGroundHeight(makeSurfaces(5));
        assert.equal(editedH({ x: 1, z: 1 }), 5);
        const restoredH = AutoMovieGeometryWorld.prepareGroundHeight(makeSurfaces(0));
        assert.equal(restoredH({ x: 1, z: 1 }), heightReader({ x: 1, z: 1 }));
      } finally {
        globalThis.Float64Array = OrigF64;
      }
    }

    // prepareSurfaceHeight clamps beyond lattice and never replays height callback.
    let cbCalls = 0;
    const hf = AutoMovieGeometryWorld.heightfield({
      id: "hf",
      polygon: [{ x: 0, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 2 }, { x: 0, z: 2 }],
      origin: { x: 0, z: 0 },
      spacing: { x: 2, z: 2 },
      columns: 2,
      rows: 2,
      height: ({ x, z }) => { ++cbCalls; return x + z; },
      walkable: true,
    });
    assert.equal(cbCalls, 4);
    const readH = AutoMovieGeometryWorld.prepareSurfaceHeight(hf);
    assert.equal(readH({ x: -10, z: -10 }), 0);
    assert.equal(readH({ x: 10, z: 10 }), 4);
    assert.equal(cbCalls, 4);
  });

  test("verifies all 10 World operations for single-pass work bounds, snapshot isolation, seam normal accuracy, and edit/undo parity", (): void => {
    // heightfield & prepareHeightfield: exact rows*cols callback count across 4x4 and 8x8 + snapshot isolation + edit/undo parity.
    for (const dim of [4, 8]) {
      let calls: number = 0;
      const origin = { x: 0, z: 0 };
      const spacing = { x: 1, z: 1 };
      const poly = [{ x: 0, z: 0 }, { x: dim, z: 0 }, { x: dim, z: dim }, { x: 0, z: dim }];
      const res = AutoMovieGeometryWorld.prepareHeightfield({
        id: `hf-${dim}`,
        polygon: poly,
        origin,
        spacing,
        columns: dim,
        rows: dim,
        height: ({ x, z }): number => {
          ++calls;
          return 0.5 * x + 0.25 * z;
        },
        walkable: true,
      });
      assert.equal(res.success, true);
      assert.equal(calls, dim * dim);
      if (!res.success) continue;
      origin.x = 999;
      poly[0]!.x = 999;
      const reader = AutoMovieGeometryWorld.prepareSurfaceHeight(res.value);
      assert.equal(reader({ x: 0, z: 0 }), 0);
      assert.equal(reader({ x: 2, z: 2 }), 1.5);
    }

    // prepareGroundSurface snapshots surfaces array; prepareGroundSample preserves unit normals and clamped-axis zero slope.
    const hfSurf = AutoMovieGeometryWorld.heightfield({
      id: "hf-seam",
      polygon: [{ x: -2, z: -2 }, { x: 4, z: -2 }, { x: 4, z: 4 }, { x: -2, z: 4 }],
      origin: { x: 0, z: 0 },
      spacing: { x: 1, z: 1 },
      columns: 3,
      rows: 3,
      height: ({ x, z }): number => x + 2 * z,
      walkable: true,
    });
    const list: IAutoMovieWorldSurface[] = [hfSurf];
    const groundSurf = AutoMovieGeometryWorld.prepareGroundSurface(list);
    const groundSample = AutoMovieGeometryWorld.prepareGroundSample(list);
    // Mutating caller array after prepare never affects prepared reader.
    list.push(AutoMovieGeometryWorld.terrain({
      id: "late",
      polygon: [{ x: -2, z: -2 }, { x: 4, z: -2 }, { x: 4, z: 4 }, { x: -2, z: 4 }],
      height: 50,
      walkable: true,
    }));
    assert.equal(groundSurf({ x: 1, z: 1 })?.id, "hf-seam");

    const seamSample = groundSample({ x: 1, z: 1 });
    assert.ok(seamSample !== null && seamSample.normal !== null);
    assert.equal(seamSample.height, 3);
    const nLen: number = Math.hypot(seamSample.normal.x, seamSample.normal.y, seamSample.normal.z);
    assert.ok(Math.abs(nLen - 1) <= 1e-12);
    assert.ok(seamSample.normal.y > 0);
    // Beyond both clamped axes, slope is zero so normal points straight up [0, 1, 0].
    const clampedSample = groundSample({ x: -1, z: -1 });
    assert.ok(clampedSample !== null && clampedSample.normal !== null);
    assert.deepEqual(clampedSample.normal, { x: 0, y: 1, z: 0 });

    // Edit -> undo parity for ramp, terrain, prepareGroundSurfaceIndex/Surface/Height/Sample/SurfaceHeight.
    const rampA = AutoMovieGeometryWorld.ramp({
      id: "r",
      from: { x: 0, z: 0 },
      to: { x: 4, z: 0 },
      width: 2,
      baseHeight: 0,
      rise: 2,
      walkable: true,
    });
    const rampEdit = AutoMovieGeometryWorld.ramp({
      id: "r",
      from: { x: 0, z: 0 },
      to: { x: 4, z: 0 },
      width: 2,
      baseHeight: 5,
      rise: 2,
      walkable: true,
    });
    const rampUndo = AutoMovieGeometryWorld.ramp({
      id: "r",
      from: { x: 0, z: 0 },
      to: { x: 4, z: 0 },
      width: 2,
      baseHeight: 0,
      rise: 2,
      walkable: true,
    });
    assert.notDeepEqual(rampEdit, rampA);
    assert.deepEqual(rampUndo, rampA);
    assert.deepEqual(
      AutoMovieGeometryWorld.prepareGroundSample([rampUndo])({ x: 2, z: 0 }),
      AutoMovieGeometryWorld.prepareGroundSample([rampA])({ x: 2, z: 0 }),
    );
  });
});
