import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieViolationKind,
  IAutoMovieSpaceLayer,
  IAutoMovieFluidDomain,
  IAutoMoviePlantingCluster,
  IAutoMoviePlantingDomain,
  IAutoMoviePlantingInstallation,
  IAutoMovieValidatePlantingInstallations,
  IAutoMovieConstraintValidation,
} from "@automovie/interface";

import { hasViolation } from "../test/archetypes/hasViolation";
import { plantingCluster } from "../test/render/plantingCluster";
import { plantingInstallation } from "../test/render/plantingInstallation";
import { plantingRecipe } from "../test/render/plantingRecipe";
import { roomEnvironment } from "../test/render/roomEnvironment";
import { validatePlantingInstallations } from "./validatePlantingInstallations";

/** A room bounded by one box cell, |x|, |z| <= 2 and 0 <= y <= `top`. */
function environment(top: number = 2): IAutoMovieSpaceLayer {
  return {
    id: "house",
    units: [],
    elements: [{ id: "tap", kind: "tap", space: "room" }],
    spaces: [
      {
        id: "room",
        kind: "room",
        parent: null,
        cells: [
          {
            id: "box",
            planes: [
              { normal: { x: 1, y: 0, z: 0 }, offset: 2 },
              { normal: { x: -1, y: 0, z: 0 }, offset: 2 },
              { normal: { x: 0, y: 1, z: 0 }, offset: top },
              { normal: { x: 0, y: -1, z: 0 }, offset: 0 },
              { normal: { x: 0, y: 0, z: 1 }, offset: 2 },
              { normal: { x: 0, y: 0, z: -1 }, offset: 2 },
            ],
          },
        ],
      },
      { id: "yard", kind: "yard", parent: null, cells: [] },
    ],
    boundaries: [{ id: "wall", kind: "wall", spaces: ["room"], elements: [] }],
    openings: [],
    connectors: [],
  };
}

/** A 1 m upright stem of radius 0.05 without foliage. */
const stem: IAutoMoviePlantingDomain = {
  version: 1,
  id: "stem",
  units: "meter",
  growth: {
    seed: 1,
    first: "trunk",
    radius: 0.05,
    rounds: 1,
    limbs: { trunk: { length: 1, taper: 0.5, gnarl: 0, twist: 0, sections: 1 } },
  },
  organs: [],
  budget: { maxBranches: 1, maxOrgans: 0 },
};

/** One member at `anchor` with unit scale and no yaw. */
function bed(
  id: string,
  anchor: IAutoMoviePlantingCluster["anchor"] = { x: 0, y: 0, z: 0 },
): IAutoMoviePlantingCluster {
  return {
    id,
    domain: "stem",
    count: 1,
    anchor,
    extent: { x: 0, z: 0 },
    seed: 2,
    minSpacing: 0,
    scale: { min: { x: 1, y: 1, z: 1 }, max: { x: 1, y: 1, z: 1 } },
    yawJitter: 0,
  };
}

function install(
  partial: Partial<IAutoMoviePlantingInstallation> = {},
): IAutoMoviePlantingInstallation {
  return {
    id: "pot",
    environment: "house",
    space: "room",
    cluster: "bed",
    kind: "potted",
    support: { kind: "boundary", boundary: "wall" },
    irrigation: null,
    ...partial,
  };
}

function props(
  partial: Partial<IAutoMovieValidatePlantingInstallations.IProps> = {},
): IAutoMovieValidatePlantingInstallations.IProps {
  return {
    environment: environment(),
    installations: [install()],
    clusters: [bed("bed")],
    domains: [stem],
    ...partial,
  };
}

function refusals(validation: IAutoMovieConstraintValidation): [string, string][] {
  return validation.success
    ? []
    : validation.errors.map((v) => [v.path, v.expected]);
}

/** A 4 m x 4 m pond over the room floor whose free surface stands at `level`. */
function pond(level: number): IAutoMovieFluidDomain {
  return {
    version: 1,
    id: "pond",
    units: "meter",
    grid: { columns: 1, rows: 1, cellX: 4, cellZ: 4, origin: { x: -2, y: 0, z: -2 } },
    solver: {
      fixedStepDuration: 0.01,
      gravity: 9.8,
      drag: 0,
      dryDepth: 0.001,
      referenceDepth: 1,
      maxSteps: 100,
    },
    boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
    bed: [0],
    depth: [level],
    solid: [false],
    sources: [],
    drains: [],
    emitters: [],
  };
}

test("admits a resolved installation whose canopy stays in its room", () => {
  assert.deepEqual(validatePlantingInstallations(props()), { success: true, value: null });
});

test("reports the first canopy corner that leaves the room", () => {
  // The canopy box is [-0.05, 0.05] x [0, 1] x [-0.05, 0.05]; with x and y
  // nested outside z, the first corner above a 0.5 m ceiling is (-0.05, 1, -0.05).
  assert.deepEqual(
    validatePlantingInstallations(props({ environment: environment(0.5) })),
    {
      success: false,
      value: null,
      errors: [
        {
          domain: "constraint",
          kind: "type",
          path: "$input.installations[0].cluster",
          expected: 'member "bed#0" reaches outside space "room"',
          reason: 'member "bed#0" reaches outside space "room"',
          fix: "Use a value for $input.installations[0].cluster that meets the requirement (member \"bed#0\" reaches outside space \"room\")",
          value: { x: -0.05, y: 1, z: -0.05 },
          severity: "error",
        },
      ],
    },
  );
});

test("skips the canopy inspection for a space without a volume", () => {
  assert.deepEqual(
    validatePlantingInstallations(
      props({ environment: environment(0.5), installations: [install({ space: "yard" })] }),
    ),
    { success: true, value: null },
  );
});

test("re-paths nested recipe and cluster findings and refuses duplicates", () => {
  assert.deepEqual(
    refusals(
      validatePlantingInstallations(
        props({
          domains: [stem, { ...stem, growth: { ...stem.growth, seed: 0.5 } }],
          clusters: [bed("bed"), { ...bed("bed"), count: 0, domain: "fern" }],
          installations: [],
        }),
      ),
    ),
    [
      ["$input.domains[1].id", 'planting recipe id "stem" is duplicated'],
      ["$input.domains[1].growth.seed", "A growth's seed is an unsigned 32-bit integer."],
      ["$input.clusters[1].id", 'planting cluster id "bed" is duplicated'],
      ["$input.clusters[1].count", "member count must be an integer within [1, Infinity]"],
      ["$input.clusters[1].domain", 'planting recipe "fern" was not supplied with this binding'],
    ],
  );
});

test("refuses references that do not resolve in the environment", () => {
  assert.deepEqual(
    refusals(
      validatePlantingInstallations(
        props({
          installations: [
            install({
              environment: "barn",
              space: "attic",
              support: { kind: "element", element: "trellis" },
              irrigation: {
                port: "hose",
                demandLitresPerDay: 0,
                medium: "potable",
                fluidDomain: null,
              },
            }),
            install({
              id: "pot",
              cluster: "missing",
              support: { kind: "surface", surface: "floor" },
            }),
            install({ id: "sill", support: { kind: "boundary", boundary: "fence" } }),
          ],
        }),
      ),
    ),
    [
      [
        "$input.installations[0].environment",
        'planting installation must cite its owning built environment "house"',
      ],
      [
        "$input.installations[0].space",
        'logical space "attic" does not resolve in built environment "house"',
      ],
      [
        "$input.installations[0].support.element",
        'support element "trellis" does not resolve in built environment "house"',
      ],
      [
        "$input.installations[0].irrigation.port",
        'irrigation port "hose" does not resolve in built environment "house"',
      ],
      [
        "$input.installations[0].irrigation.demandLitresPerDay",
        "irrigation demand must be strictly positive",
      ],
      ["$input.installations[1].id", 'planting installation id "pot" is duplicated'],
      [
        "$input.installations[1].support.surface",
        'support patch "floor" does not resolve in built environment "house"',
      ],
      [
        "$input.installations[1].cluster",
        'planting cluster "missing" was not supplied with this binding',
      ],
      [
        "$input.installations[2].support.boundary",
        'support boundary "fence" does not resolve in built environment "house"',
      ],
      [
        "$input.installations[2].cluster",
        'planting cluster "bed" is already placed by installation "pot"',
      ],
    ],
  );
});

test("binds a planting of any name to the fluid domain it cites", () => {
  const irrigation = {
    port: "tap",
    demandLitresPerDay: 1,
    medium: "pond",
    fluidDomain: "pond",
  };
  assert.deepEqual(
    refusals(
      validatePlantingInstallations(
        props({
          clusters: [bed("bed"), bed("reeds"), bed("lilies")],
          installations: [
            install({ kind: "reeds" }),
            install({ id: "planter", cluster: "reeds", irrigation }),
            install({ id: "pond-edge", cluster: "lilies", kind: "mangrove stand", irrigation }),
          ],
        }),
      ),
    ),
    [
      [
        "$input.installations[1].irrigation.fluidDomain",
        'fluid domain "pond" was not supplied with this binding',
      ],
      [
        "$input.installations[2].irrigation.fluidDomain",
        'fluid domain "pond" was not supplied with this binding',
      ],
    ],
  );
  assert.deepEqual(
    validatePlantingInstallations(
      props({ installations: [install({ irrigation })], fluidDomains: [pond(1)] }),
    ),
    { success: true, value: null },
  );
});

test("refuses a member rooted above, or beside, the free surface", () => {
  const reeds: IAutoMoviePlantingInstallation = install({
    kind: "reeds",
    irrigation: { port: "tap", demandLitresPerDay: 1, medium: "pond", fluidDomain: "pond" },
  });
  assert.deepEqual(
    validatePlantingInstallations(
      props({ installations: [reeds], clusters: [bed("bed", { x: 0, y: 0.5, z: 0 })], fluidDomains: [pond(0.25)] }),
    ),
    {
      success: false,
      value: null,
      errors: [
        {
          domain: "constraint",
          kind: "range",
          path: "$input.installations[0].irrigation.fluidDomain",
          expected: 'member "bed#0" is rooted above the free surface of "pond" at 0.25',
          reason: 'member "bed#0" is rooted above the free surface of "pond" at 0.25',
          fix: "Use a value for $input.installations[0].irrigation.fluidDomain that meets the requirement (member \"bed#0\" is rooted above the free surface of \"pond\" at 0.25)",
          value: 0.5,
          overshoot: 0.25,
          severity: "error",
        },
      ],
    },
  );
  assert.deepEqual(
    validatePlantingInstallations(
      props({ installations: [reeds], clusters: [bed("bed", { x: 0, y: 0.5, z: 0 })], fluidDomains: [pond(0.5)] }),
    ),
    { success: true, value: null },
  );
  const beside: IAutoMovieFluidDomain = {
    ...pond(1),
    grid: { ...pond(1).grid, origin: { x: 1, y: 0, z: 1 } },
  };
  assert.deepEqual(
    refusals(
      validatePlantingInstallations(
        props({ installations: [reeds], fluidDomains: [beside] }),
      ),
    ),
    [
      [
        "$input.installations[0].irrigation.fluidDomain",
        'fluid domain "pond" states no free surface under member "bed#0"',
      ],
    ],
  );
});

test("measures the slope of the support against the recipe's own range", () => {
  const on = (normal?: { x: number; y: number; z: number }): [string, string][] =>
    refusals(
      validatePlantingInstallations(
        props({
          domains: [{ ...stem, footing: { slope: { least: 0, most: 20 } } }],
          installations: [install({ support: { kind: "boundary", boundary: "wall", ...(normal ? { normal } : {}) } })],
        }),
      ),
    );
  assert.deepEqual(on({ x: 0, y: 1, z: 0 }), []);
  assert.deepEqual(on({ x: 0, y: Math.sqrt(3), z: 1 }), [
    ["$input.installations[0].support.normal", 'recipe "stem" needs 0 to 20 degrees of slope, not 30'],
  ]);
  assert.deepEqual(on().map(([path]) => path), ["$input.installations[0].support.normal"]);
});

test("measures the water over a root against the recipe's own range", () => {
  const irrigation = { port: "tap", demandLitresPerDay: 1, medium: "pond", fluidDomain: "pond" };
  const mangrove: IAutoMoviePlantingDomain = { ...stem, footing: { depth: { least: 0.1, most: 0.6 } } };
  const at = (level: number | null): [string, string][] =>
    refusals(
      validatePlantingInstallations(
        props({
          domains: [mangrove],
          installations: [install(level === null ? {} : { irrigation })],
          ...(level === null ? {} : { fluidDomains: [pond(level)] }),
        }),
      ),
    );
  assert.deepEqual(at(0.4), []);
  assert.deepEqual(at(1), [["$input.installations[0].cluster", 'member "bed#0" needs 0.1 to 0.6 m of water, not 1']]);
  assert.deepEqual(at(null), [["$input.installations[0].cluster", 'member "bed#0" needs 0.1 to 0.6 m of water, not 0']]);
});

describe("the lobby fern bed in its room", () => {
  type Irrigation = NonNullable<IAutoMoviePlantingInstallation["irrigation"]>;
  interface ICheck {
    installations?: IAutoMoviePlantingInstallation[];
    clusters?: IAutoMoviePlantingCluster[];
    domains?: IAutoMoviePlantingDomain[];
    fluidDomains?: IAutoMovieFluidDomain[];
    semantic?: boolean;
    ceiling?: number;
    half?: number;
  }
  const check = (input: ICheck): IAutoMovieConstraintValidation =>
    validatePlantingInstallations({
      environment: roomEnvironment({ semantic: input.semantic, ceiling: input.ceiling, half: input.half }),
      installations: input.installations ?? [plantingInstallation()],
      clusters: input.clusters ?? [plantingCluster()],
      domains: input.domains ?? [plantingRecipe()],
      fluidDomains: input.fluidDomains,
    });
  const refuses = (input: ICheck, kind: AutoMovieViolationKind, path: string): void => assert.ok(hasViolation(check(input), kind, path), `${kind} at ${path}`);
  const installed = (patch: Partial<IAutoMoviePlantingInstallation>): ICheck => ({ installations: [plantingInstallation(patch)] });
  const supply = (patch: Partial<Irrigation>): Irrigation => ({ port: "stand-pipe", demandLitresPerDay: 4, medium: "potable", fluidDomain: null, ...patch });
  /** A 4 x 4 pond, 1.5 m deep over a flat bed at y = -1, its corner at (-2, -2): the free surface is at y = 0.5. */
  const water = (overrides: Partial<IAutoMovieFluidDomain> = {}): IAutoMovieFluidDomain => ({
    version: 1,
    id: "atrium-pond",
    units: "meter",
    grid: { columns: 4, rows: 4, cellX: 1, cellZ: 1, origin: { x: -2, y: -1, z: -2 } },
    solver: { fixedStepDuration: 0.03125, gravity: 8, drag: 0, dryDepth: 0, referenceDepth: 2, maxSteps: 100 },
    boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
    bed: new Array<number>(16).fill(0),
    depth: new Array<number>(16).fill(1.5),
    solid: new Array<boolean>(16).fill(false),
    sources: [],
    drains: [],
    emitters: [],
    ...overrides,
  });
  /** One fixed, unscaled, unturned member at the cluster's anchor. */
  const SINGLE: Partial<IAutoMoviePlantingCluster> = { count: 1, extent: { x: 0, z: 0 }, minSpacing: 0, yawJitter: 0, scale: { min: { x: 1, y: 1, z: 1 }, max: { x: 1, y: 1, z: 1 } } };

  test("admits any name on any support and two installations of distinct clusters", () => {
    assert.ok(check(installed({ irrigation: null })).success);
    assert.ok(check(installed({ kind: "ivy", support: { kind: "boundary", boundary: "window-wall" } })).success);
    assert.ok(check(installed({ kind: "ivy" })).success, "ivy in a trough on the floor");
    assert.ok(check({ installations: [plantingInstallation(), plantingInstallation({ id: "roof-planting", cluster: "roof-bed" })], clusters: [plantingCluster(), plantingCluster({ id: "roof-bed" })] }).success);
  });

  test("re-paths a recipe whose organs outgrow their cap instead of throwing", () => {
    refuses(
      { domains: [plantingRecipe({ organs: [{ id: "leaf", density: 4, minLevel: 1, size: { x: 0.05, y: 0.1, z: 0.05 }, scaleJitter: 0, rollJitter: 0 }], budget: { maxBranches: 64, maxOrgans: 2 } })] },
      "range",
      "$input.domains[0].budget.maxOrgans",
    );
  });

  test("names a member in water past the pond's last column or row, or over a depth array that stops short", () => {
    const reeds = (anchor: { x: number; y: number; z: number }, domain: IAutoMovieFluidDomain = water()): ICheck => ({
      ...installed({ kind: "reeds", irrigation: supply({ medium: "pond", fluidDomain: "atrium-pond" }) }),
      clusters: [plantingCluster({ count: 3, anchor, extent: { x: 0.5, z: 0.5 } })],
      fluidDomains: [domain],
    });
    assert.ok(check(reeds({ x: 0, y: 0, z: 0 })).success);
    refuses(reeds({ x: 0, y: 1, z: 0 }), "range", "$input.installations[0].irrigation.fluidDomain");
    refuses(reeds({ x: 5, y: 0, z: 0 }), "type", "$input.installations[0].irrigation.fluidDomain");
    refuses(reeds({ x: 0, y: 0, z: 5 }), "type", "$input.installations[0].irrigation.fluidDomain");
    refuses(reeds({ x: 0, y: 0, z: 0 }, water({ depth: [] })), "type", "$input.installations[0].irrigation.fluidDomain");
  });

  test("checks the grown canopy, not the root, against the ceiling", () => {
    const upright: ICheck = { clusters: [plantingCluster(SINGLE)] };
    assert.ok(check({ ...upright, ceiling: 4 }).success);
    refuses({ ...upright, ceiling: 1 }, "type", "$input.installations[0].cluster");
    assert.ok(check({ ...upright, ceiling: 1, domains: [plantingRecipe({ growth: { ...plantingRecipe().growth, age: { stage: 0, onset: 0.25 } } })] }).success, "dormant");
    const away: ICheck = { clusters: [plantingCluster({ anchor: { x: 40, y: 0, z: 0 }, count: 2 })] };
    refuses(away, "type", "$input.installations[0].cluster");
    assert.ok(check({ ...away, semantic: true }).success);
  });

  test("measures stem radius and leaf-card width, scaled per axis, against the walls", () => {
    // A vertical trunk at x = 0 in a room of half-width 1/5, its cards unrolled.
    const recipe = (radius: number, width: number | null, stage: number = 1): IAutoMoviePlantingDomain =>
      plantingRecipe({
        growth: { ...plantingRecipe().growth, rounds: 1, radius, age: { stage, onset: 0 } },
        organs: width === null ? [] : [{ id: "leaf", density: 2, minLevel: 0, size: { x: width, y: 1 / 8, z: 1 / 16 }, scaleJitter: 0, rollJitter: 0 }],
      });
    const fit = (domain: IAutoMoviePlantingDomain, xScale: number = 1, semantic: boolean = false): IAutoMovieConstraintValidation =>
      check({
        installations: [plantingInstallation({ irrigation: null })],
        clusters: [plantingCluster({ ...SINGLE, scale: { min: { x: xScale, y: 1, z: 1 }, max: { x: xScale, y: 1, z: 1 } } })],
        domains: [domain],
        half: 1 / 5,
        semantic,
      });
    const crosses = (result: IAutoMovieConstraintValidation): boolean => hasViolation(result, "type", "$input.installations[0].cluster");
    assert.ok(crosses(fit(recipe(1 / 4, null))), "a 1/4 m stem");
    assert.ok(fit(recipe(1 / 8, null)).success, "a 1/8 m stem");
    assert.ok(crosses(fit(recipe(1 / 16, 1 / 2))), "a 1/2 m card on an inside trunk");
    assert.ok(fit(recipe(1 / 16, 1 / 4)).success, "a 1/4 m card");
    assert.ok(crosses(fit(recipe(1 / 16, 1 / 4), 2)), "the 1/4 m card doubled along x");
    // The same card with a leaf twice as wide as the stock blade.
    const narrow: IAutoMoviePlantingDomain = recipe(1 / 16, 1 / 4);
    const wide = {
      positions: [0, -0.5, 0, 1, 0.5, 0, -1, 0.5, 0],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      uvs: [0.5, 0, 1, 1, 0, 1],
      indices: [0, 1, 2],
      skin: null,
    };
    assert.ok(crosses(fit({ ...narrow, organs: [{ ...narrow.organs[0]!, mesh: wide }] })), "a leaf wider than the blade");
    assert.ok(fit(recipe(1 / 4, 1 / 2, 0)).success, "no growth, no volume");
    assert.ok(fit(recipe(1 / 4, 1 / 2), 1, true).success, "a semantic room");
  });
});

test("inspects the members that find a place, and none of a cluster that cannot be arranged", () => {
  const told = (partial: Partial<IAutoMoviePlantingCluster>): [string, string][] =>
    refusals(
      validatePlantingInstallations(
        props({ environment: environment(0.5), clusters: [{ ...bed("bed"), ...partial }] }),
      ),
    );
  assert.deepEqual(told({ count: 2, minSpacing: 0.5 }), [
    ["$input.clusters[0].count", "the region holds at most 1 members 0.5 m apart, but 2 are declared"],
    ["$input.installations[0].cluster", 'member "bed#0" reaches outside space "room"'],
  ]);
  assert.deepEqual(told({ count: 0 }), [
    ["$input.clusters[0].count", "member count must be an integer within [1, Infinity]"],
  ]);
});
