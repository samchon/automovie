import type { IAutoMovieModelDeclaration, IAutoMovieModelPublication } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeFamilies } from "../../internal/models/AutoMovieArchetypeFamilies";
import { BUILDING_INPUTS } from "./internal/BUILDING_INPUTS";
import { MOUNTED_FIXTURE_INPUTS } from "./internal/MOUNTED_FIXTURE_INPUTS";
import { OBSTACLE_INPUTS } from "./internal/OBSTACLE_INPUTS";
import { PLAYGROUND_INPUTS } from "./internal/PLAYGROUND_INPUTS";
import { PLUMBING_INPUTS } from "./internal/PLUMBING_INPUTS";
import { SWING_INPUTS } from "./internal/SWING_INPUTS";
import { WALL_INPUTS } from "./internal/WALL_INPUTS";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { listArchetypeFamilies } from "./internal/listArchetypeFamilies";

afterAll(() => archetypeFamilyCompiler.close());

type Create = (params?: Record<string, unknown>, seed?: number) => IAutoMovieModelDeclaration;

const { architecture } = AutoMovieArchetypeFamilies;

/** Every architecture export that builds a finished model, with the unit of each size it publishes. */
const PRODUCERS = Object.fromEntries(
  Object.entries(architecture).filter(([, family]) => "create" in family),
) as unknown as Readonly<Record<string, { create: Create; UNITS: Readonly<Record<string, string>> }>>;

/** A whole specimen of each family that publishes no bands, and of what the listed ones leave out. */
const SPECIMENS: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
  "AutoMovieArchetypeElevator/panel": {
    mass: 750, wall: 0.05, leaf: 0.03, panel: { floors: 5, lowest: 0.9, pitch: 0.06, button: 0.035, travel: 0.003 },
  },
  "AutoMovieArchetypeEscalator/transition": {
    rise: 4, incline: 28, transition: { level: 2, lowerRadius: 1, upperRadius: 1 },
    mass: 7500, plate: 0.05, landing: 1, railOffset: 0.1, railDiameter: 0.08,
  },
  AutoMovieArchetypeSectionalDoor: BUILDING_INPUTS.sectionalDoor,
  "AutoMovieArchetypeWall/full": WALL_INPUTS.full,
  "AutoMovieArchetypeWall/low": WALL_INPUTS.low,
  AutoMovieArchetypeRobotArm: { ...architecture.AutoMovieArchetypeRobotArm.REFERENCE },
  AutoMovieArchetypeBellFrame: MOUNTED_FIXTURE_INPUTS.bellFrame,
  "AutoMovieArchetypeBin/wheelieBin": {
    kind: "wheelieBin", source: "specimen", width: 0.48, depth: 0.48, height: 0.86, top: 0.93, overallDepth: 0.555,
    handle: 0.34, wheel: 0.2, mass: 9.5, wall: 0.004, bar: 0.025, wheelWidth: 0.045, lidTravel: 120,
  },
  "AutoMovieArchetypeBin/dumpster": {
    kind: "dumpster", source: "specimen", width: 1.5, depth: 1, height: 0.9, top: 1.05, baseDepth: 0.8, mass: 150,
    pocketWidth: 0.1, pocketHeight: 0.15,
  },
  AutoMovieArchetypeClimbingHold: MOUNTED_FIXTURE_INPUTS.climbingHold,
  AutoMovieArchetypeCrosstie: OBSTACLE_INPUTS.crosstie,
  AutoMovieArchetypeCrowdBarrier: OBSTACLE_INPUTS.crowdBarrier,
  AutoMovieArchetypeDrawbridge: {},
  AutoMovieArchetypeLoadingTower: MOUNTED_FIXTURE_INPUTS.loadingTower,
  AutoMovieArchetypeRopeStanchions: OBSTACLE_INPUTS.ropeAndPosts,
  AutoMovieArchetypeRoundabout: PLAYGROUND_INPUTS.roundabout,
  AutoMovieArchetypeSeesaw: PLAYGROUND_INPUTS.seesaw,
  AutoMovieArchetypeSwing: SWING_INPUTS,
  AutoMovieArchetypeTrafficCone: { model: "cone 28 in", baseHeight: 0.025 },
  AutoMovieArchetypeValve: { ...PLUMBING_INPUTS.valve, model: "4in" },
};

/** What an escalator's rise, incline and transitions decide. */
const ESCALATOR_UNSTATED = [
  "flat", "level", "lowerRadius", "upperRadius", "halfIncline",
  "lowerAdvance", "lowerApothem", "lowerHalfChord", "lowerProjection",
  "upperAdvance", "upperApothem", "upperHalfChord", "upperProjection",
  "tangentRise", "tangentLength", "tangentRun",
] satisfies Unstated<typeof architecture.AutoMovieArchetypeEscalator>[];

/**
 * The recorded sizes of a variant that its author does not state there: those the family measures
 * from others or takes through another parameter, and those of a fitting the variant leaves out.
 */
const UNSTATED: Readonly<Record<string, readonly string[]>> = {
  // The caller supplies the plank gap through build.joint. The crossing tests vary it against the deck mass.
  AutoMovieArchetypeDrawbridge: ["joint"] satisfies Unstated<typeof architecture.AutoMovieArchetypeDrawbridge>[],
  AutoMovieArchetypeElevator: [
    ...["height", "doorHeight"] satisfies Unstated<typeof architecture.AutoMovieArchetypeElevator>[],
    // Only a riders' panel and the landing doors of `lift` have these.
    "panelPlate", "panelMargin", "frame",
  ],
  "AutoMovieArchetypeElevator/panel": ["height", "doorHeight", "frame"],
  // A rated speed takes only the maker's inclinations.
  AutoMovieArchetypeEscalator: [...ESCALATOR_UNSTATED, "incline"],
  "AutoMovieArchetypeEscalator/transition": ESCALATOR_UNSTATED,
  "AutoMovieArchetypeFloorHazardPatch/puddle": ["mass"],
  "AutoMovieArchetypeFloorHazardPatch/wetFloorPatch": ["mass"],
  AutoMovieArchetypeJerseyBarrier: ["mass", "lowerRun"],
  AutoMovieArchetypeOverheadBin: [
    "latchEdge", "latchSeat", "latchReach",
  ] satisfies Unstated<typeof architecture.AutoMovieArchetypeOverheadBin>[],
  AutoMovieArchetypeRamp: ["run", "length"] satisfies Unstated<typeof architecture.AutoMovieArchetypeRamp>[],
  AutoMovieArchetypeStairs: ["slant"] satisfies Unstated<typeof architecture.AutoMovieArchetypeStairs>[],
  AutoMovieArchetypeWashingMachine: ["drumHalfAngle", "drumShell", "drumCorner"],
  "AutoMovieArchetypeWindowCovering/curtainPanel": ["mass"],
};

/** The published sizes of a family that its `create` takes no parameter for. */
type Unstated<Family extends { create: (params: never, seed: never) => unknown; UNITS: object }> =
  Exclude<keyof Family["UNITS"], keyof Parameters<Family["create"]>[0]>;

const familyOf = (name: string): string => name.split("/")[0]!;

/** Each variant, and whether its own sizes are drawn from bands. */
const VARIANTS: readonly (readonly [name: string, create: Create, drawn: boolean])[] = [
  ...Object.entries(listArchetypeFamilies())
    .filter(([name]) => familyOf(name) in PRODUCERS)
    .map(([name, { create }]) => [name, create, true] as const),
  ...Object.entries(SPECIMENS).map(([name, specimen]) => [
    name,
    (params, seed) => PRODUCERS[familyOf(name)]!.create({ ...specimen, ...params }, seed),
    false,
  ] as const satisfies readonly [string, Create, boolean]),
];

/** Everything a caller reads from the finished model except the record of its inputs. */
const read = (publication: IAutoMovieModelPublication): string => {
  const { dimensions: _dimensions, provenance: _provenance, ...model } = publication.model;
  const rig = requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "statedRig" }));
  return JSON.stringify({ model, rig }, (_key, value: unknown) => value instanceof Map ? [...value] : value);
};

/** The stated sizes that change neither the finished model nor a check of another size. */
const ignored = (
  create: Create, units: Readonly<Record<string, string>>, unstated: readonly string[], drawn: boolean,
): string[] => {
  const compile = (params?: Record<string, unknown>) => archetypeFamilyCompiler.model.compile(create(params, 1));
  const { dimensions } = requireArchetypeFixture(compile()).model;
  assert.deepEqual(unstated.filter((name) => !(name in dimensions)), [], "an exemption of a size the model lacks");
  const own = Object.entries(dimensions).filter((entry): entry is [string, number] =>
    entry[0] in units && entry[1] !== undefined && !unstated.includes(entry[0]));
  // State every drawn size, so moving one draws no other anew.
  const base = drawn ? Object.fromEntries(own) : {};
  const before = read(requireArchetypeFixture(compile(base)));
  return own.flatMap(([name, value]) => {
    const step = units[name] === "" && Number.isInteger(value) ? 1 : 0.01 * (value || 1);
    // One moved model that differs proves the reading, so the other step is built only without it.
    if ([value + step, value - step].some((moved) => {
      const answer = compile({ ...base, [name]: moved });
      return answer.success && read(answer.value) !== before;
    })) return [];
    // A size that only bounds another one shows in that one's finding.
    if ([0.25 * value, 4 * value].some((moved) => {
      const answer = compile({ ...base, [name]: moved });
      return answer.success
        ? read(answer.value) !== before
        : answer.errors.some(({ segments }) => !segments.includes(name));
    })) return [];
    return [`${name} at ${value}`];
  });
};

test("every finished architecture family has a specimen", () => {
  assert.deepEqual(
    [...new Set(VARIANTS.map(([name]) => familyOf(name)))].sort(),
    Object.keys(PRODUCERS).sort(),
  );
});

describe("a finished model reads every size its author states", () => {
  test.each(VARIANTS)("%s", (name, create, drawn) => {
    assert.deepEqual(ignored(create, PRODUCERS[familyOf(name)]!.UNITS, UNSTATED[name] ?? [], drawn), []);
  });
});
