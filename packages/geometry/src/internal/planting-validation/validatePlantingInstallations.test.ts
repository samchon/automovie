import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieViolationKind,
  IAutoMovieBuiltEnvironment,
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
function environment(top: number = 2): IAutoMovieBuiltEnvironment {
  return {
    version: 1,
    id: "house",
    units: "meter",
    buildings: [],
    models: [],
    modelReferences: [],
    elements: [
      {
        id: "tap",
        kind: "tap",
        parent: null,
        transform: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        model: null,
        space: "room",
      },
    ],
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
    surfaces: [],
    walkable: [],
  };
}

/** A 1 m upright stem of radius 0.05 without foliage. */
const stem: IAutoMoviePlantingDomain = {
  version: 1,
  id: "stem",
  units: "meter",
  seed: 1,
  structure: {
    levels: 1,
    axis: { x: 0, y: 1, z: 0 },
    length: 1,
    radius: 0.05,
    lengthRatio: 0.5,
    radiusRatio: 0.5,
    children: [{ id: "a", direction: { x: 1, y: 1, z: 0 }, offset: 1 }],
    directionJitter: 0,
    lengthJitter: 0,
    gravitropism: 0,
  },
  growth: { stage: 1, onset: 0 },
  pruning: { kind: "none" },
  foliage: null,
  budget: { maxBranches: 1, maxLeaves: 0 },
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
    attempts: 1,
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
    branchMaterial: null,
    leafMaterial: null,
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
    sprays: [],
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
          domains: [stem, { ...stem, seed: 0.5 }],
          clusters: [bed("bed"), { ...bed("bed"), count: 0, domain: "fern" }],
          installations: [],
        }),
      ),
    ),
    [
      ["$input.domains[1].id", 'planting recipe id "stem" is duplicated'],
      ["$input.domains[1].seed", "planting seed must be a safe integer"],
      ["$input.clusters[1].id", 'planting cluster id "bed" is duplicated'],
      ["$input.clusters[1].count", "member count must be an integer within [1, 10000]"],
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

test("refuses a green wall carried by a floor patch", () => {
  assert.deepEqual(
    refusals(
      validatePlantingInstallations(
        props({
          installations: [
            install({ kind: "green-wall", support: { kind: "surface", surface: "floor" } }),
          ],
        }),
      ),
    ),
    [
      [
        "$input.installations[0].support.surface",
        'support patch "floor" does not resolve in built environment "house"',
      ],
      [
        "$input.installations[0].support",
        "a green wall must be trained against a boundary or an element, not carried by a floor patch",
      ],
    ],
  );
});

test("binds aquatic planting, and only it, to a supplied fluid domain", () => {
  const irrigation = {
    port: "tap",
    demandLitresPerDay: 1,
    medium: "pond" as const,
    fluidDomain: "pond",
  };
  assert.deepEqual(
    refusals(
      validatePlantingInstallations(
        props({
          clusters: [bed("bed"), bed("reeds"), bed("lilies")],
          installations: [
            install({ kind: "aquatic" }),
            install({ id: "planter", cluster: "reeds", irrigation }),
            install({ id: "pond-edge", cluster: "lilies", kind: "aquatic", irrigation }),
          ],
        }),
      ),
    ),
    [
      [
        "$input.installations[0].irrigation",
        "aquatic planting must cite the fluid domain its roots stand in",
      ],
      ["$input.installations[1].irrigation.fluidDomain", "only aquatic planting may cite a fluid domain"],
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
});

test("refuses an aquatic member rooted above, or beside, the free surface", () => {
  const aquatic: IAutoMoviePlantingInstallation = install({
    kind: "aquatic",
    irrigation: { port: "tap", demandLitresPerDay: 1, medium: "pond", fluidDomain: "pond" },
  });
  assert.deepEqual(
    validatePlantingInstallations(
      props({ installations: [aquatic], clusters: [bed("bed", { x: 0, y: 0.5, z: 0 })], fluidDomains: [pond(0.25)] }),
    ),
    {
      success: false,
      value: null,
      errors: [
        {
          domain: "constraint",
          kind: "range",
          path: "$input.installations[0].irrigation.fluidDomain",
          expected: 'aquatic member "bed#0" is rooted above the free surface of "pond" at 0.25',
          reason: 'aquatic member "bed#0" is rooted above the free surface of "pond" at 0.25',
          fix: "Use a value for $input.installations[0].irrigation.fluidDomain that meets the requirement (aquatic member \"bed#0\" is rooted above the free surface of \"pond\" at 0.25)",
          value: 0.5,
          overshoot: 0.25,
          severity: "error",
        },
      ],
    },
  );
  assert.deepEqual(
    validatePlantingInstallations(
      props({ installations: [aquatic], clusters: [bed("bed", { x: 0, y: 0.5, z: 0 })], fluidDomains: [pond(0.5)] }),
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
        props({ installations: [aquatic], fluidDomains: [beside] }),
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
    sprays: [],
    ...overrides,
  });
  /** One fixed, unscaled, unturned member at the cluster's anchor. */
  const SINGLE: Partial<IAutoMoviePlantingCluster> = { count: 1, extent: { x: 0, z: 0 }, minSpacing: 0, yawJitter: 0, scale: { min: { x: 1, y: 1, z: 1 }, max: { x: 1, y: 1, z: 1 } } };

  test("admits a green wall on a boundary and two installations of distinct clusters", () => {
    assert.ok(check(installed({ irrigation: null })).success);
    assert.ok(check(installed({ kind: "green-wall", support: { kind: "boundary", boundary: "window-wall" } })).success);
    assert.ok(check({ installations: [plantingInstallation(), plantingInstallation({ id: "roof-planting", cluster: "roof-bed" })], clusters: [plantingCluster(), plantingCluster({ id: "roof-bed" })] }).success);
  });

  test("re-paths a recipe whose foliage outgrows its leaf cap instead of throwing", () => {
    refuses(
      { domains: [plantingRecipe({ foliage: { density: 4, minLevel: 1, size: { x: 0.05, y: 0.1, z: 0.05 }, scaleJitter: 0, rollJitter: 0 }, budget: { maxBranches: 64, maxLeaves: 2 } })] },
      "range",
      "$input.domains[0].budget.maxLeaves",
    );
  });

  test("names an aquatic member past the pond's last column or row, or over a depth array that stops short", () => {
    const aquatic = (anchor: { x: number; y: number; z: number }, domain: IAutoMovieFluidDomain = water()): ICheck => ({
      ...installed({ kind: "aquatic", irrigation: supply({ medium: "pond", fluidDomain: "atrium-pond" }) }),
      clusters: [plantingCluster({ count: 3, anchor, extent: { x: 0.5, z: 0.5 } })],
      fluidDomains: [domain],
    });
    assert.ok(check(aquatic({ x: 0, y: 0, z: 0 })).success);
    refuses(aquatic({ x: 0, y: 1, z: 0 }), "range", "$input.installations[0].irrigation.fluidDomain");
    refuses(aquatic({ x: 5, y: 0, z: 0 }), "type", "$input.installations[0].irrigation.fluidDomain");
    refuses(aquatic({ x: 0, y: 0, z: 5 }), "type", "$input.installations[0].irrigation.fluidDomain");
    refuses(aquatic({ x: 0, y: 0, z: 0 }, water({ depth: [] })), "type", "$input.installations[0].irrigation.fluidDomain");
  });

  test("checks the grown canopy, not the root, against the ceiling", () => {
    const upright: ICheck = { clusters: [plantingCluster(SINGLE)] };
    assert.ok(check({ ...upright, ceiling: 4 }).success);
    refuses({ ...upright, ceiling: 1 }, "type", "$input.installations[0].cluster");
    assert.ok(check({ ...upright, ceiling: 1, domains: [plantingRecipe({ growth: { stage: 0, onset: 0.25 } })] }).success, "dormant");
    const away: ICheck = { clusters: [plantingCluster({ anchor: { x: 40, y: 0, z: 0 }, count: 2 })] };
    refuses(away, "type", "$input.installations[0].cluster");
    assert.ok(check({ ...away, semantic: true }).success);
  });

  test("measures stem radius and leaf-card width, scaled per axis, against the walls", () => {
    // A vertical trunk at x = 0 in a room of half-width 1/5, its cards unrolled.
    const recipe = (radius: number, width: number | null, stage: number = 1): IAutoMoviePlantingDomain =>
      plantingRecipe({
        structure: { ...plantingRecipe().structure, levels: 1, radius },
        growth: { stage, onset: 0 },
        foliage: width === null ? null : { density: 2, minLevel: 0, size: { x: width, y: 1 / 8, z: 1 / 16 }, scaleJitter: 0, rollJitter: 0 },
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
    assert.ok(fit(recipe(1 / 4, 1 / 2, 0)).success, "no growth, no volume");
    assert.ok(fit(recipe(1 / 4, 1 / 2), 1, true).success, "a semantic room");
  });
});

test("inspects no arrangement for an invalid cluster", () => {
  assert.deepEqual(
    refusals(
      validatePlantingInstallations(
        props({ environment: environment(0.5), clusters: [{ ...bed("bed"), attempts: 0 }] }),
      ),
    ),
    [["$input.clusters[0].attempts", "placement attempts must be an integer within [1, 64]"]],
  );
});
