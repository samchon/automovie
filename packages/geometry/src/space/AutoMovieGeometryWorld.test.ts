import assert from "node:assert/strict";
import { nclose, throwsError } from "@automovie/config";
import type { IAutoMovieGroundQueryPoint, IAutoMovieMaterial, IAutoMovieWorldBlock, IAutoMovieWorldGroundSample, IAutoMovieWorldHeightfield, IAutoMovieWorldLandmark, IAutoMovieWorldPlacement, IAutoMovieWorldRamp, IAutoMovieWorldRoute, IAutoMovieWorldSurface } from "@automovie/interface";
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
});

const STONE: IAutoMovieMaterial = {
  id: "stone",
  name: null,
  baseColor: { r: 0.4, g: 0.4, b: 0.4, a: 1, hex: null },
  metallic: 0,
  roughness: 0.7,
  emissive: null,
  opacity: 1,
  baseColorTexture: null,
};

describe("AutoMovieGeometryWorld.inspectPlacements", (): void => {
  /** A body that fills the box between two corners. */
  function body(
    id: string,
    min: [number, number, number],
    max: [number, number, number],
  ): IAutoMovieWorldPlacement.IBody {
    return {
      id,
      bounds: {
        min: { x: min[0], y: min[1], z: min[2] },
        max: { x: max[0], y: max[1], z: max[2] },
      },
    };
  }

  /** A level surface over an outline given as pairs of x and z. */
  function surface(
    id: string,
    height: number,
    outline: readonly [number, number][],
  ): IAutoMovieWorldSurface {
    return {
      id,
      polygon: outline.map(([x, z]) => ({ x, z })),
      height: { kind: "constant", value: height },
      walkable: true,
    };
  }

  const ground: IAutoMovieWorldSurface = surface("ground", 0, [[-5, -5], [11, -5], [11, 11], [-5, 11]]);
  const platform: IAutoMovieWorldSurface = surface("platform", 1, [[1, 1], [5, 1], [5, 5], [1, 5]]);
  const house: IAutoMovieWorldPlacement.IBody = body("house", [2, 0, 2], [4, 2, 4]);
  const raised: IAutoMovieWorldPlacement.IBody = body("raised", [2, 1, 2], [4, 3, 4]);
  const road: IAutoMovieWorldRoute = {
    id: "road",
    waypoints: [{ x: 0, z: 0 }, { x: 8, z: 0 }],
    width: 2,
  };
  const square: IAutoMovieWorldLandmark = {
    id: "square",
    position: { x: 3, y: 0, z: 1.5 },
    radius: 0.5,
    meaning: "A point beside the road.",
  };
  const paths = (input: Partial<IAutoMovieWorldPlacement.IInput>): string[] =>
    AutoMovieGeometryWorld.inspectPlacements({
      bodies: [],
      surfaces: [],
      routes: [],
      landmarks: [],
      ...input,
    }).map(({ path }) => path);

  /**
   * A layout holds where bodies stand whole on a surface, boxes only touch,
   * routes are free and landmarks are reached.
   *
   * Scenarios:
   *
   * 1. Two bodies with a common face on the ground, beside a free road.
   * 2. A body on a platform above the ground.
   * 3. A landmark on the edge of a walkable surface, and one whose radius just
   *    meets the width of a road.
   */
  test("a layout without contradiction gives no finding", (): void => {
    assert.deepEqual(paths({
      bodies: [house, body("annex", [4, 0, 2], [5, 2, 4])],
      surfaces: [ground],
      routes: [road],
      landmarks: [square],
    }), []);
    assert.deepEqual(paths({ bodies: [raised], surfaces: [ground, platform] }), []);
    assert.deepEqual(paths({
      surfaces: [ground],
      landmarks: [{ ...square, position: { x: 11, y: 0, z: 3 } }],
    }), []);
    assert.deepEqual(paths({ routes: [road], landmarks: [square] }), []);
  });

  /**
   * Every contradiction is told at the entry that has it, all in one answer.
   *
   * Scenarios:
   *
   * 1. An overlap, a float, an overhang and a notch of the surface.
   * 2. A road whose width, and not its line, meets a body, also at an oblique
   *    end.
   * 3. A landmark away from everything, and one on a surface that nobody walks.
   * 4. One of each kind together, in the documented order.
   * 5. A stated tolerance admits a gap below it.
   */
  test("every contradiction of a layout is told at its entry", (): void => {
    assert.deepEqual(paths({ bodies: [house, { ...house, id: "twin" }], surfaces: [ground] }), ["$input.bodies[0]"]);
    assert.deepEqual(paths({ bodies: [raised], surfaces: [ground] }), ["$input.bodies[0]"]);
    assert.deepEqual(paths({
      bodies: [house],
      surfaces: [surface("small", 0, [[2.5, 2.5], [3.5, 2.5], [3.5, 3.5], [2.5, 3.5]])],
    }), ["$input.bodies[0]"]);
    assert.deepEqual(paths({
      bodies: [house],
      surfaces: [surface("notched", 0, [[0, 0], [2.5, 0], [3, 3], [3.5, 0], [8, 0], [8, 8], [0, 8]])],
    }), ["$input.bodies[0]"]);
    for (const [from, to] of [[{ x: 0, z: 1.25 }, { x: 8, z: 1.25 }], [{ x: 0, z: 0 }, { x: 1, z: 1 }]] as const)
      assert.deepEqual(paths({
        bodies: [house],
        surfaces: [ground],
        routes: [{ ...road, waypoints: [from, to] }],
      }), ["$input.routes[0]"]);
    assert.deepEqual(paths({ landmarks: [square] }), ["$input.landmarks[0]"]);
    assert.deepEqual(paths({
      surfaces: [{ ...ground, walkable: false }],
      landmarks: [square],
    }), ["$input.landmarks[0]"]);
    assert.deepEqual(paths({
      bodies: [house, body("floating", [3, 1, 3], [6, 3, 6])],
      surfaces: [ground],
      routes: [{ ...road, waypoints: [{ x: 3, z: 0 }, { x: 3, z: 1.5 }] }],
      landmarks: [{ ...square, position: { x: 40, y: 0, z: 0 } }],
    }), ["$input.bodies[0]", "$input.bodies[1]", "$input.routes[0]", "$input.landmarks[0]"]);
    const sunk: IAutoMovieWorldPlacement.IBody = body("sunk", [2, -0.01, 2], [4, 2, 4]);
    assert.deepEqual(paths({ bodies: [sunk], surfaces: [ground] }), ["$input.bodies[0]"]);
    assert.deepEqual(paths({ bodies: [sunk], surfaces: [ground], tolerance: 0.02 }), []);
  });
});

describe("AutoMovieGeometryWorld.block", (): void => {
  /**
   * An upright solid of any primitive shape stands with its lowest point at the
   * height of its base.
   *
   * Scenarios:
   *
   * 1. Each shape gives the box around it, the node at its centre and a model
   *    that wears the stated material.
   * 2. The block is a body of `inspectPlacements` and stands on a level surface
   *    at its base.
   * 3. A size of zero, and one that vanishes far from the origin, give a
   *    finding and no block.
   */
  test("an upright solid stands on its base with its model, node and box", (): void => {
    const base: IAutoMovieWorldBlock.IInput["base"] = { x: 8, y: 1, z: 8 };
    const cases: readonly [IAutoMovieWorldBlock.IInput["shape"], [number, number, number]][] = [
      [{ type: "box", width: 3, height: 4, depth: 5 }, [3, 4, 5]],
      [{ type: "sphere", radius: 2 }, [4, 4, 4]],
      [{ type: "capsule", radius: 1, height: 2 }, [2, 4, 2]],
      [{ type: "cylinder", radius: 1, height: 2 }, [2, 2, 2]],
      [{ type: "cone", radius: 1, height: 2 }, [2, 2, 2]],
    ];
    for (const [shape, [x, y, z]] of cases) {
      const made = AutoMovieGeometryWorld.block({ id: "mass", shape, base, material: STONE });
      assert.ok(made.success);
      const { bounds, model, node }: IAutoMovieWorldBlock = made.value;
      assert.deepEqual(bounds, {
        min: { x: 8 - x / 2, y: 1, z: 8 - z / 2 },
        max: { x: 8 + x / 2, y: 1 + y, z: 8 + z / 2 },
      });
      assert.deepEqual(node.transform.translation, { x: 8, y: 1 + y / 2, z: 8 });
      assert.equal(node.model, model.id);
      assert.deepEqual(model.parts.map(({ geometry }) => geometry), [{ type: "primitive", shape }]);
      assert.equal(model.parts[0]!.material, STONE.id);
      assert.deepEqual(model.materials, [STONE]);
      assert.deepEqual(AutoMovieGeometryWorld.inspectPlacements({
        bodies: [made.value],
        surfaces: [AutoMovieGeometryWorld.terrain({
          id: "plinth",
          polygon: [{ x: 0, z: 0 }, { x: 16, z: 0 }, { x: 16, z: 16 }, { x: 0, z: 16 }],
          height: 1,
          walkable: false,
        })],
        routes: [],
        landmarks: [],
      }), []);
    }
    for (const input of [
      { base, shape: { type: "box", width: 0, height: 4, depth: 5 } },
      { base: { ...base, x: 2 ** 54 }, shape: { type: "box", width: 1, height: 4, depth: 5 } },
    ] as const) {
      const made = AutoMovieGeometryWorld.block({ id: "mass", material: STONE, ...input });
      assert.equal(made.value, null);
      assert.deepEqual(made.success ? [] : made.errors.map(({ path }) => path), ["$input.shape"]);
    }
  });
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
});
