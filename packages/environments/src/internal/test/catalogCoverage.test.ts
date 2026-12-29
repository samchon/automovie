import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentContent,
  IAutoMoviePartSpace,
  IAutoMovieSpaceLayer,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { types } from "node:util";
import { afterAll, describe, test } from "vitest";

import * as environments from "../../index";
import { plainBox } from "./place-changes/plainBox";
import { plainDoor } from "./place-changes/plainDoor";

type Published = typeof environments;

type OptionalKeys<P> = {
  [K in keyof P]-?: object extends Pick<P, K> ? K : never;
}[keyof P];

/** What the catalog states of one public function. */
interface IEntry<P> {
  /** A sound request from which each choice departs. */
  readonly base: P;

  /** Another value of every optional input, each of which changes the place. */
  readonly choices: { readonly [K in OptionalKeys<P>]: NonNullable<P[K]> };

  /** Files of other workspace members that call it, from the repository root. */
  readonly uses: readonly string[];

  /** Declare the request and compile the smallest place that holds it. */
  readonly stand: (props: P) => IAutoMovieSpaceLayer | IAutoMovieCompiledEnvironment | readonly unknown[];
}

/** The type checker asks for every export, function and optional input. */
type Catalog = {
  readonly [N in keyof Published]: {
    readonly [F in keyof Published[N] as Published[N][F] extends (...args: never[]) => unknown ? F : never]: Published[N][F] extends (
      props: infer P,
    ) => unknown
      ? IEntry<P>
      : never;
  };
};

const compiler: AutoMovieCompiler = new AutoMovieCompiler({
  capacity: 64 * 1024 * 1024,
  brands: types,
});
afterAll(() => compiler.close());

const finish = { color: "#a68865", metallic: 0, roughness: 0.5 };
const room = { type: "size", width: 8, depth: 8 } as const;
const at = (x: number, y = 0) => ({ xyz: [x, y, 0], xyzw: [0, 0, 0, 1] }) as const;
const block = plainBox([0.4, 0.4, 0.4]);
const fixture = {
  id: "stand", model: block, relation: { type: "at", at: { x: 0, z: 0 } },
} as const;
const seat = {
  name: "seat", frame: at(0),
  use: { part: {
    ...block,
    ports: { ...block.ports, top: { frame: at(0, 0.2), accepts: "support" as const } },
  } },
};
const cell: IAutoMoviePartSpace = {
  type: "space", id: "unit", places: [seat],
  ports: { wait: { anchor: ["seat", "top"], accepts: "both" } },
};
const west = { name: "west", frame: at(-2), space: cell };
const east = { name: "east", frame: at(2), space: cell };
const cells = { name: "bay", keys: ["a", "b", "c", "d"], space: cell };
const hall = {
  id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 },
} as const;
const door = (name: string, x: number) => ({
  placement: { name, frame: at(x), use: { part: plainDoor({}) } },
  control: "swing", active: [10, 90],
}) as const;
const link = { id: "cross", from: ["west", "wait"], to: ["east", "wait"] } as const;

function stand(subject: IAutoMovieEnvironmentContent | IAutoMoviePartSpace) {
  const result = compiler.environment.compile(subject.type === "space"
    ? { type: "environment", id: "site", entries: [], space: subject }
    : { type: "environment", id: "site", entries: [{ type: "place", id: "unit", content: subject }] });
  assert.ok(result.success, JSON.stringify(!result.success && result.errors));
  if (subject.type === "building") {
    const display = compiler.environment.display(result.value);
    assert.ok(display.success);
    return display.value;
  }
  return result.value;
}

function composition<P>(
  compose: (props: P) => IAutoMoviePartSpace | IAutoMovieEnvironmentContent,
  base: NoInfer<P>,
  choices: IEntry<NoInfer<P>>["choices"],
  uses: readonly string[] = [],
): IEntry<P> {
  return { base, choices, uses, stand: (props) => stand(compose(props)) };
}

/** A declaration fragment whose use requires a containing layout or other entries. */
function fragment<P>(
  declare: (props: P) => unknown,
  base: NoInfer<P>,
  choices: IEntry<NoInfer<P>>["choices"],
  uses: readonly string[] = [],
): IEntry<P> {
  return { base, choices, uses, stand: (props) => [declare(props)] };
}

const location = { file: "places.ts", line: 4, column: 1 };
const rail = { gauge: 1.2, width: 0.1, height: 0.12 };
const platform = { length: 3, width: 1.5, thickness: 0.18 };
const path = { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 15 }] };
const terrain = { width: 10, depth: 10, tolerance: 0.01, relief: { type: "plane" }, finish } as const;
const building = {
  color: "#cccccc", wallThickness: 0.15, slabThickness: 0.1,
  levels: ["floor", "upper"].map((id) => ({ id, height: 3, rooms: { hall: { type: "rectangle", value: { x: 0, z: 0, width: 5, depth: 4 } } } } as const)),
} as const;
const lift = {
  car: { part: plainDoor() }, entrances: { front: {
    site: "gate", joints: ["swing"],
    doors: { type: "model", model: { part: plainDoor() }, joints: ["swing"], aperture: "way" },
  } },
  rest: { stop: "low", doors: "closed" }, stops: { low: 0, high: 3 },
  gap: 0.15, landingDepth: 1.5, build: { wall: 0.05, slab: 0.05 },
} as const;
const layout = { id: "hall", type: "environment", entries: [] } as const;
const extra = { layoutId: "east", seed: 4, entries: [{ type: "place", id: "block", content: { type: "object", model: { part: block } } } as const], places: [seat], openings: [], children: [west], location };
const transform = { position: { x: 1, y: 0, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const passage = {
  from: ["near"], to: ["far"], form: { type: "bridge", thickness: 0.1 }, color: "#aaaaaa", width: 1.2,
} as const;

const CATALOG: Catalog = {
  AutoMovieEnvironmentLayout: {
    create: fragment(environments.AutoMovieEnvironmentLayout.create, { id: "yard", entries: [] }, {
      location, seed: 5, choices: {}, axes: {}, northBearingDeg: 15, frame: transform,
      space: cell, couplings: [], controlLimits: [], sights: [], openings: [], links: [], lightSets: [],
    }, [
      "packages/motions/src/executable/cases/staged/places/compileEnvironment.ts",
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
      "packages/motions/src/executable/cases/staged/places/panelRooms.test.ts",
    ]),
    building: fragment(environments.AutoMovieEnvironmentLayout.building, building, {
      finish: { roughness: 0.75 }, floor: finish, stairs: [{
        id: "rise", from: { level: "floor", room: "hall" }, to: { level: "upper", room: "hall" },
        width: 1, run: { type: "between", from: { x: 0.5, z: 1 }, to: { x: 4.5, z: 1 } }, steps: { count: 16 },
      }],
    }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
      "packages/motions/src/executable/cases/staged/places/panelRooms.test.ts",
      "packages/motions/src/executable/cases/staged/places/placedBuilding.test.ts",
    ]),
    lift: fragment(environments.AutoMovieEnvironmentLayout.lift, lift, {
      unlocking: 0.25, runs: "tip", call: { model: { part: block }, y: 1 },
    }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
      "packages/motions/src/executable/cases/staged/places/placedLift.test.ts",
    ]),
  },
  AutoMovieEnvironmentDefaults: {},
  AutoMovieEnvironmentFeature: {
    demand: fragment(environments.AutoMovieEnvironmentFeature.demand, {
      model: { part: block }, demand: { mount: "mount" },
    }, {}),
    finish: fragment(environments.AutoMovieEnvironmentFeature.finish, { color: "#878482" }, {
      stated: { roughness: 0.7 },
    }),
    prop: fragment(environments.AutoMovieEnvironmentFeature.prop, { model: { part: block } }, {
      placement: { relations: [], footprint: null, clearance: [] }, modelRef: "stand",
    }, [
      "packages/motions/src/executable/cases/staged/places/placedFurniture.test.ts",
      "packages/motions/src/executable/cases/staged/places/placedSupport.test.ts",
    ]),
    passage: fragment(environments.AutoMovieEnvironmentFeature.passage, passage, {
      direction: "from-to", over: [{ at: ["island"] }], clearHeight: 2.1, finish: { roughness: 0.7 },
    }),
    model: fragment(environments.AutoMovieEnvironmentFeature.model, { model: { part: block } }, {
      anchors: { entry: transform }, space: { id: "hall", surfaces: [], walkable: [] },
      grounds: ["floor"], ways: [], prop: {}, minimumViewingDistance: 0.6,
    }, [
      "packages/motions/src/executable/cases/staged/places/modelWays.test.ts",
      "packages/motions/src/executable/cases/staged/places/placedLift.test.ts",
    ]),
    terrain: fragment(environments.AutoMovieEnvironmentFeature.terrain, terrain, {
      pads: [], paths: [], water: [], streams: [], regions: [], holes: [], plantings: [],
      amenities: [], borders: [], hollows: [],
    }, [
      "packages/motions/src/executable/cases/staged/places/placedSupport.test.ts",
      "packages/motions/src/executable/cases/staged/places/placedTerrain.test.ts",
    ]),
    tree: fragment(environments.AutoMovieEnvironmentFeature.tree, {
      id: "stem", trunk: 0.1, model: { part: block },
    }, {
      footing: { dry: 0.4 }, weight: 2, scale: 0.9,
      varied: { stature: 3, heights: { least: 2, most: 4 }, trunks: { least: 0.1, most: 0.2 } },
    }, [
      "packages/motions/src/executable/cases/staged/places/placedSupport.test.ts",
      "packages/motions/src/executable/cases/staged/places/placedTerrain.test.ts",
    ]),
  },
  AutoMovieEnvironmentSite: {
    placement: fragment(environments.AutoMovieEnvironmentSite.placement, { name: "lamp", use: block, frame: at(1) }, { location }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
    ]),
    opening: fragment(environments.AutoMovieEnvironmentSite.opening, {
      path: ["east"], use: plainDoor(), mount: "mount", controls: ["swing"], width: 1, height: 2,
    }, {
      passage: "gate", location, width: 1.1, height: 2.2,
      cut: [[-0.5, 0], [0.5, 0], [0.5, 2], [0, 2.3], [-0.5, 2]],
    }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
    ]),
    terrain: fragment(environments.AutoMovieEnvironmentSite.terrain, { id: "bank", terrain }, { ...extra, terrainId: "ground" }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
    ]),
    passage: fragment(environments.AutoMovieEnvironmentSite.passage, {
      id: "route", passages: [{ id: "walk", passage }],
    }, extra),
  },
  AutoMovieEnvironmentStructure: {
    building: fragment(environments.AutoMovieEnvironmentStructure.building, { id: "house", building }, { ...extra, buildingId: "west" }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
    ]),
    lift: fragment(environments.AutoMovieEnvironmentStructure.lift, { id: "shaft", lift }, { ...extra, liftId: "cab" }),
  },
  AutoMovieEnvironmentRide: {
    trackedRide: fragment(environments.AutoMovieEnvironmentRide.trackedRide, {
      path, rail, platform, rest: 1, stops: { start: 1 }, car: { part: block }, boarding: "top",
    }, { id: "first", train: [{ id: "tail", model: { part: block }, rest: 0 }] }, [
      "packages/motions/src/executable/cases/staged/places/placedRide.test.ts",
    ]),
    trackedRideSpace: fragment(environments.AutoMovieEnvironmentRide.trackedRideSpace, {
      id: "ride", path, rail, platform, cars: [{ id: "car", part: block, rest: 1 }],
    }, { layout, places: [seat], openings: [], children: [west], location, stations: [{ id: "east", at: 2, frame: at(1) }] }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
    ]),
  },
  AutoMovieEnvironmentBuilding: {
    building: composition(environments.AutoMovieEnvironmentBuilding.building, {
      wallThickness: 0.2, slabThickness: 0.1, finish,
      levels: [{ id: "low", height: 2.8, rooms: [hall] }, { id: "high", height: 3, rooms: [hall] }],
    }, {
      floor: { ...finish, color: "#315c48" },
      roofs: [{ id: "top", thickness: 0.2, slopes: { "-z": 1, "+z": 1 }, outline: hall.outline }],
      stairs: [{
        id: "rise", from: { level: "low", room: "hall" }, to: { level: "high", room: "hall" },
        width: 1, run: { type: "between", from: { x: 1, z: 1 }, to: { x: 5, z: 1 } }, steps: { count: 16 },
      }],
    }),
  },
  AutoMovieEnvironmentFixture: {
    placementSet: {
      base: { pieces: [{ name: "chair", frame: at(1), part: block }] },
      choices: {},
      uses: [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
    ],
      stand: (props) => stand({
        type: "space", id: "set", places: environments.AutoMovieEnvironmentFixture.placementSet(props),
      }),
    },
    piece: {
      base: fixture,
      choices: {
        prop: { modelRef: "stand" },
        clear: [{ name: "approach", side: "left", depth: 0.6 }],
      },
      uses: [],
      stand: (props) => stand({
        type: "furnishing", room,
        rows: [{ id: "row", count: 2, aisle: 1, pieces: [environments.AutoMovieEnvironmentFixture.piece(props)] }],
      }),
    },
  },
  AutoMovieEnvironmentFocus: {
    compose: composition(environments.AutoMovieEnvironmentFocus.compose, {
      room, focus: fixture,
      stations: { id: "chair", model: block, relation: { keys: ["a", "b"], gap: 1 } },
    }, {}, ["packages/cli/scaffold/production/src/examples/teaRoom.ts"]),
  },
  AutoMovieEnvironmentStations: {
    around: composition(environments.AutoMovieEnvironmentStations.around, {
      id: "suite", room, focus: fixture,
      stations: { id: "chair", model: block, relation: { keys: ["a", "b"], gap: 1 } },
      sites: { approach: { x: 0, y: 0, z: -1 } },
    }, {}),
  },
  AutoMovieEnvironmentRoom: {
    plannedRoom: composition(environments.AutoMovieEnvironmentRoom.plannedRoom, {
      room, slots: { stand: { model: block, relation: fixture.relation } },
    }, {}),
    roomSpace: fragment(environments.AutoMovieEnvironmentRoom.roomSpace, {
      id: "floor", pieces: [{ name: "chair", frame: at(1), part: block }],
    }, { layout: { ...layout, id: "second" }, openings: [], children: [west] }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
    ]),
    furnishedRoom: composition(environments.AutoMovieEnvironmentRoom.furnishedRoom, {
      room, pieces: [fixture], rows: [{ id: "row", count: 1, aisle: 1, pieces: [fixture] }],
    }, {
      keepClear: [{ id: "exit", outline: { type: "rectangle", x: -3, z: -3, width: 1, depth: 1 } }],
      pieces: [{ ...fixture, id: "second" }],
      rows: [{ id: "row", count: 2, aisle: 1, pieces: [fixture] }],
      overrides: { stand: { type: "at", at: { x: 1, z: 0 } } },
    }, [
      "packages/motions/src/executable/cases/staged/composedSettings.test.ts",
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
      "packages/motions/src/executable/cases/staged/places/placedSupport.test.ts",
    ]),
  },
  AutoMovieEnvironmentSpace: {
    compose: fragment(environments.AutoMovieEnvironmentSpace.compose, { id: "yard", places: [] }, {
      ways: [], openings: [], ports: {}, seed: 42, values: { rise: 1 }, draw: { family: "yard", units: {} },
      bindings: {}, axes: {}, controlLimits: [], sights: [], links: [], stations: [], location,
      layout: {
        id: "yard", type: "environment",
        entries: [{ id: "stand", type: "place", content: { type: "object", model: { part: block } } }],
      },
      children: [west, east],
    }, [
      "packages/motions/src/executable/cases/staged/composedPanel.test.ts",
      "packages/motions/src/executable/cases/staged/composedSettings.test.ts",
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
      "packages/motions/src/executable/cases/staged/places/panelRooms.test.ts",
    ]),
  },
  AutoMovieEnvironmentTrack: {
    section: fragment(environments.AutoMovieEnvironmentTrack.section, rail, { finish, segments: 16 }),
    trackedRideSpace: composition(environments.AutoMovieEnvironmentTrack.trackedRideSpace, {
      id: "yard",
      ways: [{ id: "rail", way: { direction: { x: 0, y: 0, z: 1 } } }],
      cars: [{ name: "truck", part: block, way: "rail", rest: 2 }],
      platforms: [seat],
    }, {}),
    carrier: composition(environments.AutoMovieEnvironmentTrack.carrier, {
      way: { direction: { x: 0, y: 1, z: 0 }, before: 1, after: 1 },
      cars: [{ id: "cab", model: plainDoor({}), rest: 0 }],
    }, {
      level: true,
      casing: { clearance: 0.25, wall: 0.1, finish },
      stops: [{ id: "end", at: 1, site: "gate", gap: 0.15, landing: { depth: 1.5, thickness: 0.1, finish } }],
      sections: [{ id: "rail", finish, outlines: [[
        { x: 1, y: 0 }, { x: 1.1, y: 0 }, { x: 1.1, y: 0.1 }, { x: 1, y: 0.1 },
      ]] }],
      couplings: [{
        type: "sum",
        terms: [
          { coordinate: { thing: ["cab"], joint: "swing" }, factor: 1 },
          { coordinate: { thing: [], joint: "cab" }, factor: -1 },
        ],
        range: { least: 0, most: 0 },
      }],
    }),
  },
  AutoMovieEnvironmentLift: {
    lift: composition(environments.AutoMovieEnvironmentLift.lift, {
      car: block, entrances: { front: { site: "top" } },
      rest: { stop: "low", doors: "closed" }, stops: { low: 0, high: 3 },
      gap: 0.15, landingDepth: 1.5, unlocking: 0.35,
      build: { wall: 0.05, slab: 0.05, landing: finish, shaft: finish },
    }, {
      runs: "foot", call: { model: { part: plainBox([0.05, 0.1, 0.02]) }, y: 1 },
    }, ["packages/motions/src/executable/cases/staged/conveyanceCases.ts"]),
  },
  AutoMovieEnvironmentSpine: {
    compose: composition(environments.AutoMovieEnvironmentSpine.compose, {
      id: "line", cells, spacing: 2,
      course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 8 }] },
    }, {}),
  },
  AutoMovieEnvironmentCourt: {
    compose: composition(environments.AutoMovieEnvironmentCourt.compose, {
      id: "court", cells, radius: 5, middle: { name: "square", frame: at(0), space: cell },
    }, {}),
  },
  AutoMovieEnvironmentStack: {
    compose: composition(environments.AutoMovieEnvironmentStack.compose, {
      id: "tower", cells, height: 3, links: [],
    }, {}),
  },
  AutoMovieEnvironmentTiers: {
    compose: composition(environments.AutoMovieEnvironmentTiers.compose, {
      id: "stands", cells, rise: 1, run: 2, stage: { ...seat, name: "stage", frame: at(-3) }, sights: [],
    }, {}),
  },
  AutoMovieEnvironmentGate: {
    compose: composition(environments.AutoMovieEnvironmentGate.compose, {
      id: "pair", thresholds: [door("west", -2), door("east", 2)], maxActive: 1,
    }, {}),
  },
  AutoMovieEnvironmentNetwork: {
    compose: composition(environments.AutoMovieEnvironmentNetwork.compose, {
      id: "crossing", nodes: [west, east], links: [link],
    }, {}),
  },
  AutoMovieEnvironmentWorkLine: {
    compose: composition(environments.AutoMovieEnvironmentWorkLine.compose, {
      id: "line", stations: [{ cell: west, wait: "wait" }, { cell: east, wait: "wait" }],
      load: { name: "load", space: { type: "space", id: "box", places: [{ ...seat, frame: at(0, 0.2) }] } },
    }, {}),
  },
  AutoMovieEnvironmentGround: {
    compose: composition(environments.AutoMovieEnvironmentGround.compose, {
      id: "yard", terrain: { width: 8, depth: 8, relief: { type: "plane" }, finish, tolerance: 0.05 },
      paths: [], landmarks: [{
        point: { id: "post", at: { x: 1, z: 1 } },
        content: { type: "object", model: { part: block } },
      }],
    }, {}),
  },
  AutoMovieEnvironmentOpening: {
    betweenRooms: {
      // The two rooms share a wall along z and one along x.
      base: {
        id: "way",
        kind: "passage",
        from: "loft",
        to: "store",
        edge: { from: { x: 4, z: 2 }, to: { x: 4, z: 5 } },
        width: 1,
        height: 2,
      },
      choices: {
        edge: { from: { x: 4, z: 2 }, to: { x: 6, z: 2 } },
        along: { align: "start" },
        sill: 0.5,
        outline: [
          { x: -0.5, y: 0 },
          { x: 0.5, y: 0 },
          { x: 0, y: 1.5 },
        ],
      },
      uses: ["packages/motions/src/executable/cases/staged/composedSettings.test.ts"],
      stand: standOpening,
    },
  },
};

/** An L-shaped room, a smaller one in its notch and one opening of their storey. */
function standOpening(
  props: environments.AutoMovieEnvironmentOpening.IBetweenRooms,
): IAutoMovieSpaceLayer {
  const compiled = compiler.environment.compile({
    type: "environment",
    id: "town",
    entries: [
      {
        id: "house",
        type: "place",
        content: {
          type: "building",
          levels: [
            {
              id: "ground",
              height: 2.75,
              rooms: [
                {
                  id: "loft",
                  outline: {
                    type: "polygon",
                    vertices: [
                      { x: 0, z: 0 },
                      { x: 6, z: 0 },
                      { x: 6, z: 2 },
                      { x: 4, z: 2 },
                      { x: 4, z: 5 },
                      { x: 0, z: 5 },
                    ],
                  },
                },
                {
                  id: "store",
                  outline: { type: "rectangle", x: 4, z: 2, width: 2, depth: 3 },
                },
              ],
              openings: [
                environments.AutoMovieEnvironmentOpening.betweenRooms(props),
              ],
            },
          ],
          wallThickness: 0.25,
          slabThickness: 0.25,
          finish: { color: "#c1b7a5", metallic: 0, roughness: 0.5 },
        },
      },
    ],
  });
  assert.ok(
    compiled.success,
    JSON.stringify(!compiled.success && compiled.errors),
  );
  const layers = compiler.environment.spaceLayers(compiled.value);
  assert.ok(layers.success);
  return layers.value[0]!;
}

/** Names of the functions that the package publishes, as `Namespace.function`. */
function published(root: object): string[] {
  return Object.entries(root)
    .flatMap(([owner, members]) =>
      Object.entries(members as object)
        .filter(([, value]) => typeof value === "function")
        .map(([name]) => `${owner}.${name}`),
    )
    .sort();
}

/** Files that call each function by its published name. */
function callers(
  names: readonly string[],
  files: ReadonlyMap<string, string>,
): Record<string, string[]> {
  return Object.fromEntries(
    names.map((name) => [
      name,
      [...files]
        .filter(([, text]) =>
          new RegExp(`\\b${name.replace(".", "\\.")}\\b`, "u").test(text),
        )
        .map(([file]) => file)
        .sort(),
    ]),
  );
}

/** Sources of every workspace member whose manifest names this package. */
function dependents(): Map<string, string> {
  const root: string = join(__dirname, "../../../../..");
  const members: string[] = [
    ...readdirSync(join(root, "packages")).map((name) => `packages/${name}`),
    "packages/cli/scaffold/production",
    "test",
    "website",
  ].filter((member) => {
    const manifest: string = join(root, member, "package.json");
    if (member === "packages/environments" || !existsSync(manifest))
      return false;
    const fields = JSON.parse(readFileSync(manifest, "utf8"));
    return [fields.dependencies, fields.devDependencies].some(
      (field) => field?.["@automovie/environments"] !== undefined,
    );
  });
  return new Map(
    members.flatMap((member) =>
      readdirSync(join(root, member, "src"), {
        recursive: true,
        encoding: "utf8",
      })
        .filter((file) => /\.[cm]?tsx?$/u.test(file))
        .map((file): [string, string] => [
          `${member}/src/${file.replaceAll("\\", "/")}`,
          readFileSync(join(root, member, "src", file), "utf8"),
        ]),
    ),
  );
}

describe("environment catalog", (): void => {
  const entries = Object.entries(CATALOG).flatMap(([owner, members]) =>
    Object.entries(members).map(
      ([name, entry]) => [`${owner}.${name}`, entry] as const,
    ),
  );
  const names: string[] = entries.map(([name]) => name).sort();

  test("compiles the supplied layout and children in a composed space", () => {
    const { base, choices } = CATALOG.AutoMovieEnvironmentSpace.compose;
    const compile = (input: environments.AutoMovieEnvironmentSpace.IProps) =>
      stand(environments.AutoMovieEnvironmentSpace.compose(input));
    const plain = compile(base);
    assert.notDeepEqual(compile({ ...base, layout: choices.layout }), plain);
    assert.notDeepEqual(compile({ ...base, children: choices.children }), plain);
  });

  test("records every published function and the files that call it", (): void => {
    assert.deepEqual(names, published(environments));
    assert.deepEqual(
      published({ ...environments, Added: { make: (): void => {} } }),
      ["Added.make", ...names].sort(),
    );

    assert.deepEqual(
      callers(names, dependents()),
      Object.fromEntries(entries.map(([name, { uses }]) => [name, [...uses]])),
    );
    const planted: ReadonlyMap<string, string> = new Map([
      ["other.ts", "AutoMovieEnvironmentOpening.betweenRoomsLater({});"],
      ["reader.ts", "AutoMovieEnvironmentOpening.betweenRooms({});"],
    ]);
    assert.deepEqual(callers(names, planted), Object.fromEntries(names.map((name) => [
      name, name === "AutoMovieEnvironmentOpening.betweenRooms" ? ["reader.ts"] : [],
    ])));
  });

  test.each(entries)(
    "changes the place by every optional input of %s",
    (_name, { base, choices, stand }): void => {
      const plain = stand(base);
      assert.deepEqual(stand({ ...base }), plain);
      for (const [key, value] of Object.entries(choices))
        assert.notDeepEqual(stand({ ...base, [key]: value }), plain, key);
    },
  );
});
