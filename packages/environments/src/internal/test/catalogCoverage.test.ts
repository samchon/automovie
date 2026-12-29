import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentPassage,
  IAutoMoviePartOpening,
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
import { catalogReading } from "./catalogReading";
import { environmentCalls } from "./environmentCalls";
import { plainBox } from "./place-changes/plainBox";
import { plainDoor } from "./place-changes/plainDoor";
import { plantedParcel } from "./place-changes/plantedParcel";

type Published = typeof environments;

type OptionalKeys<P> = {
  [K in keyof P]-?: object extends Pick<P, K> ? K : never;
}[keyof P];

/** What the catalog states of one public function. */
interface IEntry<P> {
  /** A sound request from which each choice departs. */
  readonly base: P;

  /** Another value of every optional input, with its own reader or downstream contract. */
  readonly choices: { readonly [K in OptionalKeys<P>]: NonNullable<P[K]> };

  /** Files of other workspace members that call it, from the repository root. */
  readonly uses: readonly string[];

  /** Declare the request and compile the smallest place that holds it. */
  readonly stand: (props: P, option?: string, owner?: AutoMovieCompiler) => readonly unknown[];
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
const middle = { name: "middle", frame: at(0), space: cell };
const cells = { name: "bay", keys: ["a", "b", "c", "d"], space: cell };
const hall = {
  id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 },
} as const;
const door = (name: string, x: number) => ({
  placement: { name, frame: at(x), use: { part: plainDoor({}) } },
  control: "swing", active: [10, 90],
}) as const;
const link = { id: "cross", from: ["west", "wait"], to: ["east", "wait"] } as const;
const detour = [
  { id: "first", from: link.from, to: ["middle", "wait"] },
  { id: "last", from: ["middle", "wait"], to: link.to },
] as const;

type Subject = IAutoMovieEnvironmentContent | IAutoMoviePartSpace | IAutoMovieEnvironmentDeclaration;

function stand(subject: Subject, option?: string) {
  return catalogReading(compiler, subject, option);
}

function composition<P>(
  compose: (props: P, option?: string) => Subject,
  base: NoInfer<P>,
  choices: IEntry<NoInfer<P>>["choices"],
  uses: readonly string[] = [],
): IEntry<P> {
  return { base, choices, uses, stand: (props, option, owner = compiler) => catalogReading(owner, compose(props, option), option) };
}

/** A declaration fragment whose use requires a containing layout or other entries. */
function inSetting<P, T>(declare: (props: P) => T, contain: (part: T, option?: string) => Subject): (props: P, option?: string) => Subject {
  return (props, option) => contain(declare(props), option);
}

const location = { file: "places.ts", line: 4, column: 1 };
const installation = { path: ["house", "ground", "doorway"], use: plainDoor(), mount: "mount", controls: ["swing"] } as const;
const polygon: environments.AutoMovieEnvironmentSite.ICustomCutOpeningProps = {
  ...installation, cut: [[-0.5, 0], [0.5, 0], [0.5, 2], [0, 2.3], [-0.5, 2]],
};
const rail = { gauge: 1.2, width: 0.1, height: 0.12 };
const platform = { length: 3, width: 1.5, thickness: 0.18 };
const path = { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 15 }] };
const terrain = { width: 20, depth: 20, tolerance: 0.01, relief: { type: "plane" }, finish } as const;
const patch = { type: "rectangle", x: 3, z: 3, width: 4, depth: 4 } as const;
const grade = { margin: 0.5, cut: 0.5, fill: 0.5 };
const lane = {
  id: "lane", width: 1, grade, finish: { color: "#517488" },
  points: [{ type: "local", x: 3, z: 3 }, { type: "local", x: 3, z: 12 }],
} as const;
const platformCar = {
  ...block,
  sites: { boarding: { frame: at(0, 0.2), surface: { type: "rectangle", width: 0.4, depth: 0.25 } } },
} as const;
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
  gap: 0.15, landingDepth: 1.5, build: { wall: 0.05, slab: 0.05, pit: 0.25, overhead: 0.5 },
} as const;
const layout = { id: "hall", type: "environment", entries: [] } as const;
const openings = [environments.AutoMovieEnvironmentSite.opening({ ...installation, width: 1.1, height: 2 })];
const extra = {
  layoutId: "east", seed: 4,
  entries: [{ type: "place", id: "block", content: { type: "object", model: { part: block } } } as const],
  places: [seat], openings, children: [west], location,
};
const transform = { position: { x: 1, y: 0, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const passage = {
  from: ["near"], to: ["far"], form: { type: "bridge", thickness: 0.1 }, color: "#aaaaaa", width: 1.2,
} as const;

const banks = ([["near", 0, 0], ["island", 1, 2], ["far", 0, 4]] as const).map(
  ([id, x, z]: readonly [string, number, number]) => ({
    type: "place", id, place: { offset: { x, y: 0, z } },
    content: { type: "mass", outline: { type: "rectangle", x: 20, z: 0, width: 1, depth: 1 }, height: 1, finish },
  }) as const,
);
function crossing(content: IAutoMovieEnvironmentPassage): IAutoMovieEnvironmentDeclaration {
  return { type: "environment", id: "yard", entries: [...banks, { id: "span", type: "connect", content }] };
}

const hallLayout: IAutoMovieEnvironmentDeclaration = {
  type: "environment", id: "floor", entries: [{
    id: "house", type: "place",
    content: environments.AutoMovieEnvironmentBuilding.building({
      wallThickness: 0.15, slabThickness: 0.1, finish,
      levels: [{
        id: "ground", height: 3,
        rooms: [hall, { id: "next", outline: { ...hall.outline, x: 6 } }],
        openings: [environments.AutoMovieEnvironmentOpening.betweenRooms({
          id: "doorway", kind: "passage", from: "hall", to: "next", width: 1, height: 2,
        })],
      }],
    }),
  }],
};

function doorway(opening: IAutoMoviePartOpening): IAutoMoviePartSpace {
  return { type: "space", id: "doors", places: [], openings: [opening], layout: hallLayout };
}

const hallEntries = hallLayout.entries;
const westEnd = { ...seat, name: "start", frame: at(-3) };
const eastEnd = { ...seat, name: "end", frame: at(3) };

const orchard = {
  id: "orchard", type: "place", place: { offset: { x: 30, y: 0, z: 0 } },
  content: { type: "terrain", ...plantedParcel(4) },
} as const;
const gateEntries = { ...extra, entries: [...hallEntries, orchard, ...extra.entries] };
const limits = [{
  id: "airlock", maxActive: 1, members: ["start", "end"].map((id) => ({
    thing: [id] as const, control: "swing", active: [10, 90] as const,
  })),
}];
const screenSight = [{ id: "privacy", from: ["start"], to: ["end"], bound: "at-most", share: 0 }] as const;
const walk = [{ id: "walk", from: ["start"], to: ["end"] }] as const;
const axes = { gate: ["closed", "open"] } as const;

function yard(props: Parameters<typeof environments.AutoMovieEnvironmentLayout.create>[0], option?: string) {
  const entries = [door("start", -3), door("end", 3)].map(({ placement }) => ({
    id: placement.name, type: "place",
    place: { offset: { x: placement.frame.xyz[0], y: 0, z: 0 } },
    content: { type: "object", model: placement.use },
  }) as const);
  return environments.AutoMovieEnvironmentLayout.create({
    ...props,
    entries: option === "seed" ? [orchard] : option === "choices"
      ? [...props.entries, { ...extra.entries[0]!, id: "mobile", when: { axis: "gate", option: "open" } }]
      : ["sights", "links", "couplings", "controlLimits"].includes(option ?? "") ? entries : props.entries,
  });
}

function composeYard(props: environments.AutoMovieEnvironmentSpace.IProps, option?: string) {
  const compose = environments.AutoMovieEnvironmentSpace.compose;
  if (option === "ports") return compose({
    id: "parent", places: [], children: [
      { name: "child", frame: at(0), space: compose(props) },
      { name: "load", place: { on: ["child", "pickup"], by: ["seat", "mount"] },
        space: { type: "space", id: "box", places: [seat] } },
    ],
  });
  if (option === "ways") return compose({
    ...props, places: [...props.places, ...environments.AutoMovieEnvironmentFixture.placementSet({
      pieces: [{ name: "truck", part: block, along: { way: "rail", rest: 2 } }],
    })],
  });
  if (option === "controlLimits") return compose({
    ...props, places: [door("start", -3).placement, door("end", 3).placement],
  });
  if (option === "seed" || option === "values" || option === "bindings" || option === "draw")
    return compose({
      seed: 7,
      draw: option === "seed" ? {
        family: "yard", units: { rise: "m" },
        bands: { rise: { minimum: 0.5, maximum: 2, unit: "m", source: { type: "estimate", reason: "Test post height" } } },
      } : { family: "yard", units: { rise: "m" }, fixed: { rise: 0.5 } },
      ...props,
      places: [{ ...westEnd, frame: { xyz: [-3, { dimension: "rise" }, 0], xyzw: [0, 0, 0, 1] } }, eastEnd],
    });
  return compose(props);
}

const CATALOG: Catalog = {
  AutoMovieEnvironmentLayout: {
    create: composition(yard, { id: "yard", entries: extra.entries, choices: { gate: "closed" }, seed: 19 }, {
      location, seed: 5, choices: { gate: "open" }, axes, northBearingDeg: 15, frame: transform,
      space: cell, controlLimits: limits, sights: screenSight, links: walk,
      lightSets: [{ id: "night", entries: [], image: null }],
      openings: [{
        id: "hatch", kind: "hatch", hostId: "missing-slab", from: null, to: null,
        fill: { type: "void", width: 1, height: 1 },
      }],
      couplings: [{
        type: "sum", range: { least: 0, most: 0 },
        terms: [
          { coordinate: { thing: ["start"], joint: "absent" }, factor: 1 },
          { coordinate: { thing: ["end"], joint: "swing" }, factor: -1 },
        ],
      }],
    }, [
      "packages/motions/src/executable/cases/staged/places/compileEnvironment.ts",
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
      "packages/motions/src/executable/cases/staged/places/panelRooms.test.ts",
    ]),
    building: composition(environments.AutoMovieEnvironmentLayout.building, building, {
      finish: { roughness: 0.75 }, floor: finish, stairs: [{
        id: "rise", from: { level: "floor", room: "hall" }, to: { level: "upper", room: "hall" },
        width: 1, run: { type: "between", from: { x: 0.5, z: 1 }, to: { x: 4.5, z: 1 } }, steps: { count: 16 },
      }],
    }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
      "packages/motions/src/executable/cases/staged/places/panelRooms.test.ts",
      "packages/motions/src/executable/cases/staged/places/placedBuilding.test.ts",
    ]),
    lift: composition(environments.AutoMovieEnvironmentLayout.lift, lift, {
      unlocking: 0.25, runs: "tip", call: { model: { part: plainBox([0.05, 0.1, 0.02]) }, y: 1 },
    }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
      "packages/motions/src/executable/cases/staged/places/placedLift.test.ts",
    ]),
  },
  AutoMovieEnvironmentDefaults: {},
  AutoMovieEnvironmentFeature: {
    demand: composition(inSetting(environments.AutoMovieEnvironmentFeature.demand, (model) => ({ type: "object", model })), {
      model: { part: block }, demand: { mount: "mount" },
    }, {}),
    finish: composition(inSetting(environments.AutoMovieEnvironmentFeature.finish, (finish) => ({ type: "mass", outline: hall.outline, height: 1, finish })), { color: "#878482" }, {
      stated: { roughness: 0.7 },
    }),
    prop: composition(environments.AutoMovieEnvironmentFeature.prop, { model: { part: block } }, {
      placement: {
        relations: [], clearance: [],
        footprint: { min: { x: -0.5, y: 0, z: -0.5 }, max: { x: 0.5, y: 1, z: 0.5 } },
      }, modelRef: "stand",
    }, [
      "packages/motions/src/executable/cases/staged/places/placedFurniture.test.ts",
      "packages/motions/src/executable/cases/staged/places/placedSupport.test.ts",
    ]),
    passage: composition(inSetting(environments.AutoMovieEnvironmentFeature.passage, crossing), passage, {
      direction: "from-to", support: "none", over: [{ at: ["island"] }], clearHeight: 2.1, finish: { roughness: 0.7 },
    }),
    model: composition(inSetting(environments.AutoMovieEnvironmentFeature.model, (content, option) =>
      option === "ways" ? {
        type: "environment", id: "yard", entries: [...banks, { type: "place", id: "deck", content }],
      } : content), { model: { part: block } }, {
      anchors: { entry: transform }, space: { id: "hall", surfaces: [], walkable: [] },
      grounds: ["top"], prop: { modelRef: "stand" }, minimumViewingDistance: 0.6,
      ways: [{
        id: "deck", from: ["near"], to: ["far"], width: 0.4,
        points: [{ x: 0, y: 0.2, z: 0 }, { x: 0, y: 0.2, z: 4 }],
      }],
    }, [
      "packages/motions/src/executable/cases/staged/places/modelWays.test.ts",
      "packages/motions/src/executable/cases/staged/places/placedLift.test.ts",
    ]),
    terrain: composition(environments.AutoMovieEnvironmentFeature.terrain, terrain, {
      pads: [{ id: "slab", area: { type: "outline", outline: patch }, height: { type: "local", height: 0.2 }, grade }],
      paths: [lane], streams: [lane],
      water: [{ id: "pond", outline: patch, height: -0.2, grade, finish: lane.finish }],
      regions: [{ id: "grass", outline: patch, finish: lane.finish }],
      holes: [{ id: "shaft", outline: patch }], plantings: plantedParcel(4).plantings!,
      amenities: [{ id: "bench", at: { x: 3, z: 4 } }],
      borders: [{ edge: "maxX", neighbor: ["pier"], neighborEdge: "minX", heightRule: "self" }],
      hollows: [["cellar"]],
    }, [
      "packages/motions/src/executable/cases/staged/places/placedSupport.test.ts",
      "packages/motions/src/executable/cases/staged/places/placedTerrain.test.ts",
    ]),
    tree: composition(inSetting(environments.AutoMovieEnvironmentFeature.tree, (species, option) => {
      const parcel = plantedParcel(12);
      const grove = parcel.plantings![0]!;
      const other = { ...grove.species[0]!, id: "sapling" };
      return { ...parcel, type: "terrain", plantings: [{ ...grove, species: option === "weight" ? [species, other] : [species] }] };
    }), {
      id: "stem", trunk: 0.1, model: { part: plainBox([0.2, 3, 0.2], { mount: "base" }) },
    }, {
      footing: { slope: { least: 5, most: 10 } }, weight: 1000, scale: 0.9,
      varied: { stature: 3, heights: { least: 2, most: 4 }, trunks: { least: 0.1, most: 0.2 } },
    }, [
      "packages/motions/src/executable/cases/staged/places/placedSupport.test.ts",
      "packages/motions/src/executable/cases/staged/places/placedTerrain.test.ts",
    ]),
  },
  AutoMovieEnvironmentSite: {
    placement: composition(inSetting(environments.AutoMovieEnvironmentSite.placement, (part) => ({ type: "space", id: "unit", places: [part] })), { name: "lamp", use: block, frame: at(1) }, { location }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
    ]),
    opening: composition(inSetting(environments.AutoMovieEnvironmentSite.opening, doorway), {
      ...installation, width: 1, height: 2,
    }, {
      passage: "absent", location, width: 1.1, height: 2.2,
      cut: polygon.cut,
    }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
    ]),
    terrain: composition(environments.AutoMovieEnvironmentSite.terrain, { id: "bank", terrain, entries: [...hallEntries, orchard], seed: 19 }, { ...gateEntries, terrainId: "ground" }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
    ]),
    passage: composition(environments.AutoMovieEnvironmentSite.passage, {
      id: "route", entries: [...banks, ...hallEntries, orchard], seed: 19, passages: [{ id: "walk", passage }],
    }, { ...gateEntries, entries: [...banks, ...gateEntries.entries] }),
  },
  AutoMovieEnvironmentStructure: {
    building: composition(environments.AutoMovieEnvironmentStructure.building, { id: "house", building, entries: [...hallEntries, orchard], seed: 19 }, { ...gateEntries, buildingId: "west" }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
    ]),
    lift: composition(environments.AutoMovieEnvironmentStructure.lift, { id: "shaft", lift, entries: [...hallEntries, orchard], seed: 19 }, { ...gateEntries, liftId: "cab" }),
  },
  AutoMovieEnvironmentRide: {
    trackedRide: composition(environments.AutoMovieEnvironmentRide.trackedRide, {
      path, rail, platform: { ...platform, gap: 0.1 }, rest: 3, stops: { start: 3 },
      car: { part: platformCar }, boarding: "boarding",
    }, { id: "first", train: [{ id: "tail", model: { part: block }, rest: 1 }] }, [
      "packages/motions/src/executable/cases/staged/places/placedRide.test.ts",
    ]),
    trackedRideSpace: composition(environments.AutoMovieEnvironmentRide.trackedRideSpace, {
      id: "ride", path, rail, platform, layout: { ...layout, entries: hallEntries },
      cars: [{ id: "car", part: block, rest: 1 }],
    }, { layout, places: [seat], openings, children: [west], location, stations: [{ id: "east", at: 2, frame: at(1) }] }, [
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
      stand: (props, option, owner = compiler) => catalogReading(owner, {
        type: "furnishing", room,
        rows: [{ id: "row", count: 2, aisle: 1, pieces: [environments.AutoMovieEnvironmentFixture.piece(props)] }],
      }, option),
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
    }, { host: { ...layout, entries: extra.entries } }),
  },
  AutoMovieEnvironmentRoom: {
    plannedRoom: composition(environments.AutoMovieEnvironmentRoom.plannedRoom, {
      room, slots: { stand: { model: block, relation: fixture.relation } },
    }, {}),
    roomSpace: composition(environments.AutoMovieEnvironmentRoom.roomSpace, {
      id: "floor", layout: hallLayout, pieces: [{ name: "chair", frame: at(1), part: block }],
    }, { layout: { ...layout, id: "second" }, openings, children: [west] }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
    ]),
    furnishedRoom: composition(environments.AutoMovieEnvironmentRoom.furnishedRoom, {
      room, pieces: [fixture], rows: [{ id: "row", count: 1, aisle: 1, pieces: [fixture] }],
    }, {
      keepClear: [{ id: "exit", outline: { type: "rectangle", x: -0.5, z: -0.5, width: 1, depth: 1 } }],
      pieces: [{ ...fixture, id: "second" }],
      rows: [{ id: "row", count: 2, aisle: 1, pieces: [fixture] }],
      overrides: { stand: { type: "at", at: { x: 1, z: 0 } } },
    }, [
      "packages/cli/scaffold/production/src/examples/teaRoom.ts",
      "packages/motions/src/executable/cases/staged/composedSettings.test.ts",
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
      "packages/motions/src/executable/cases/staged/places/placedSupport.test.ts",
    ]),
  },
  AutoMovieEnvironmentSpace: {
    compose: composition(composeYard, {
      id: "yard", layout: hallLayout, places: [westEnd, eastEnd],
      ways: [{ id: "rail", way: { direction: { x: 1, y: 0, z: 0 } } }],
      ports: { pickup: { anchor: ["end", "top"], accepts: "support" } },
    }, {
      ways: [{ id: "rail", way: path }], openings, ports: { pickup: { anchor: ["start", "top"], accepts: "support" } },
      seed: 42, values: { rise: 1 }, draw: { family: "yard", units: { rise: "m" }, fixed: { rise: 1.5 } },
      bindings: { rise: 2 }, axes, controlLimits: limits, sights: screenSight, links: walk,
      stations: [{ id: "load", anchor: ["start"], focus: ["end"], use: { x: 0, y: 0.2, z: 0 } }], location,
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
    section: composition(inSetting(environments.AutoMovieEnvironmentTrack.section, (section) => ({
      type: "carrier", way: path, sections: [section],
      cars: [{ id: "car", model: { part: block }, rest: 1 }],
    })), rail, { finish, segments: 16 }),
    trackedRideSpace: composition(environments.AutoMovieEnvironmentTrack.trackedRideSpace, {
      id: "yard",
      ways: [{ id: "rail", way: { direction: { x: 0, y: 0, z: 1 } } }],
      cars: [{ name: "truck", part: block, way: "rail", rest: 2 }],
      platforms: [seat],
    }, {}),
    carrier: composition((props: environments.AutoMovieEnvironmentTrack.IProps, option) =>
      environments.AutoMovieEnvironmentTrack.carrier(option === "level" ? {
        ...props, way: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 2, z: 6 }] },
      } : props), {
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
          { coordinate: { thing: ["cab"], joint: "absent" }, factor: 1 },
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
    }, [
      "packages/motions/src/executable/cases/staged/conveyanceCases.ts",
      "packages/motions/src/executable/cases/staged/places/placedLift.test.ts",
    ]),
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
      id: "stands", cells, rise: 1, run: 2, stage: { ...seat, name: "stage", frame: at(-3) },
      sights: [{ id: "view", from: ["bay", "a", "seat"], to: ["stage"], bound: "at-least", share: 1 }],
    }, {}),
  },
  AutoMovieEnvironmentGate: {
    compose: composition(environments.AutoMovieEnvironmentGate.compose, {
      id: "pair", thresholds: [door("west", -2), door("east", 2)], maxActive: 1,
    }, {}),
  },
  AutoMovieEnvironmentNetwork: {
    compose: composition(environments.AutoMovieEnvironmentNetwork.compose, {
      id: "crossing", nodes: [west, { ...middle, frame: at(0, 1.5) }, east], links: [link, ...detour],
    }, {}),
  },
  AutoMovieEnvironmentWorkLine: {
    compose: composition(environments.AutoMovieEnvironmentWorkLine.compose, {
      id: "line", stations: [
        { cell: west, wait: "wait" },
        { cell: middle, wait: "wait" },
        { cell: east, wait: "wait" },
      ],
      load: { name: "load", by: ["seat", "mount"], space: { type: "space", id: "box", places: [seat] } },
    }, {}),
  },
  AutoMovieEnvironmentGround: {
    compose: composition(environments.AutoMovieEnvironmentGround.compose, {
      id: "yard", terrain: plantedParcel(4), seed: 5,
      paths: [], landmarks: [{
        point: { id: "post", at: { x: 1, z: 1 } },
        by: ["foot"],
        content: { type: "object", model: { part: block } },
      }],
    }, { seed: 19 }),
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
      uses: [
        "packages/cli/scaffold/production/src/examples/teaRoom.ts",
        "packages/motions/src/executable/cases/staged/composedSettings.test.ts",
      ],
      stand: (props, option, owner) => {
        const opening = standOpening(props, owner).openings.find(({ id }) => id === "ground/" + props.id)!;
        return option === "edge" ? [opening.boundary] : opening.profile!.outline;
      },
    },
  },
};

/** An L-shaped room, a smaller one in its notch and one opening of their storey. */
function standOpening(
  props: environments.AutoMovieEnvironmentOpening.IBetweenRooms,
  owner = compiler,
): IAutoMovieSpaceLayer {
  const compiled = owner.environment.compile({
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
  const layers = owner.environment.spaceLayers(compiled.value);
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
  const result = new Map<string, string[]>(names.map((name) => [name, []]));
  for (const file of [...files.keys()].sort())
    for (const name of environmentCalls(file, files.get(file)!))
      result.get(name)?.push(file);
  return Object.fromEntries(result);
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

  test("keeps both lift landings with zero or one millimetre of shaft clearance", () => {
    const read = (clearance: number) => {
      const input = { ...lift, build: { ...lift.build, pit: clearance, overhead: clearance } };
      const result = compiler.environment.compile({
        type: "environment", id: "house", entries: [],
        space: environments.AutoMovieEnvironmentStructure.lift({ id: "shaft", lift: input }),
      });
      assert.ok(result.success, JSON.stringify(!result.success && result.errors));
      const walls = result.value.placements.find(({ path }) => path[1] === "walls")?.bounds;
      assert.ok(walls);
      const landings = result.value.placements.filter(({ path }) => path.at(-1) === "landing");
      assert.deepEqual(landings.map(({ path }) => path[2]), ["low", "high"]);
      return { walls, frames: landings.map(({ frame }) => frame) };
    };
    const flush = read(0);
    const longer = read(0.001);
    assert.deepEqual(longer.frames, flush.frames);
    assert.ok(Math.abs(flush.walls.min.y - longer.walls.min.y - 0.001) < 1e-8);
    assert.ok(Math.abs(longer.walls.max.y - flush.walls.max.y - 0.001) < 1e-8);
    assert.deepEqual(read(0), flush);
  });

  test("measures the sill independently of an opening rename", () => {
    const { base, choices } = CATALOG.AutoMovieEnvironmentOpening.betweenRooms;
    const cut = (props: typeof base) => {
      const layer = standOpening(props);
      const profile = layer.openings.find(({ id }) => id === "ground/" + props.id)?.profile;
      assert.ok(profile);
      const ys = profile.outline.map(({ y }) => y);
      return [Math.min(...ys), Math.max(...ys)];
    };
    const original = cut(base);
    assert.deepEqual(original, [0, 2]);
    const renamed = cut({ ...base, id: "other" });
    assert.deepEqual(renamed, original);
    const raised = cut({ ...base, sill: choices.sill });
    assert.deepEqual(raised, [0.5, 2.5]);
    assert.notDeepEqual(renamed, raised);
    assert.deepEqual(cut(base), original);
  });

  test("keeps the two legs of a detour when the direct link closes", () => {
    const { base } = CATALOG.AutoMovieEnvironmentNetwork.compose;
    const read = (owner: AutoMovieCompiler, closed: boolean) => {
      const space = environments.AutoMovieEnvironmentNetwork.compose({
        ...base, links: closed ? detour : base.links,
      });
      const result = owner.environment.compile({ type: "environment", id: "town", entries: [], space });
      assert.ok(result.success, JSON.stringify(!result.success && result.errors));
      const graph = owner.environment.routeGraph(result.value);
      assert.ok(graph.success);
      return graph.value.links.map(({ connectorId, from, to, length }) => ({ connectorId, from, to, length }));
    };
    const open = read(compiler, false);
    assert.deepEqual(open.filter(({ connectorId }) => connectorId === "cross").map((edge) => edge.length), [4, 4]);
    const closed = read(compiler, true);
    assert.deepEqual(closed, open.filter(({ connectorId }) => connectorId !== "cross"));
    const first = closed.find(({ connectorId, from }) => connectorId === "first" && from.endsWith("/west/wait"))!;
    const last = closed.find(({ connectorId, to }) => connectorId === "last" && to.endsWith("/east/wait"))!;
    assert.equal(first.to, last.from);
    assert.equal(first.length + last.length, 5);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(read(fresh, true), closed);
    assert.deepEqual(read(compiler, false), open);
  });

  test("locates a blocked stage view and keeps the other tiers", () => {
    const { base } = CATALOG.AutoMovieEnvironmentTiers.compose;
    const tiers = environments.AutoMovieEnvironmentTiers.compose(base);
    const read = (owner: AutoMovieCompiler, blocked: boolean) => {
      const screen = { name: "screen", frame: at(-1.5), use: { part: plainBox([0.1, 2, 2]) } };
      const result = owner.environment.compile({
        type: "environment", id: "theatre", entries: [],
        space: blocked ? { ...tiers, places: [...tiers.places, screen] } : tiers,
      });
      assert.ok(result.value);
      return {
        seats: result.value.placements.filter(({ path }) => path[0] === "bay").map(({ path, frame }) => ({ path, frame })),
        errors: result.success ? [] : result.errors,
      };
    };
    const open = read(compiler, false);
    assert.deepEqual(open.errors, []);
    assert.equal(open.seats.length, cells.keys.length);
    const blocked = read(compiler, true);
    assert.deepEqual(blocked.seats, open.seats);
    assert.ok(blocked.errors.some(({ segments, reason }) => segments.includes("sights") && reason.includes("view")));
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(read(fresh, true), blocked);
    assert.deepEqual(read(compiler, false), open);
  });

  test("compiles the supplied layout and children in a composed space", () => {
    const { base, choices } = CATALOG.AutoMovieEnvironmentSpace.compose;
    const compile = (input: environments.AutoMovieEnvironmentSpace.IProps) =>
      stand(environments.AutoMovieEnvironmentSpace.compose(input));
    const plain = compile(base);
    assert.notDeepEqual(compile({ ...base, layout: choices.layout }), plain);
    assert.notDeepEqual(compile({ ...base, children: choices.children }), plain);
  });

  test("keeps a polygon distinct from a rectangular cut", () => {
    const rectangle = { ...installation, width: 1, height: 2 };
    const mixed = { ...rectangle, cut: polygon.cut };
    const acceptsMixed: typeof mixed extends environments.AutoMovieEnvironmentSite.IOpeningProps
      ? true : false = false;
    assert.equal(acceptsMixed, false);
    const installed = environments.AutoMovieEnvironmentSite.opening(polygon);
    assert.deepEqual(installed.cut, polygon.cut);
    assert.notDeepEqual(installed.cut, environments.AutoMovieEnvironmentSite.opening(rectangle).cut);
  });

  test("keeps a bad signed cut out of the wall and preserves a neighboring doorway", () => {
    const read = (width: number, height: number, owner: AutoMovieCompiler = compiler) => {
      const near = doorway(environments.AutoMovieEnvironmentSite.opening({ ...installation, width, height }));
      const other = doorway(environments.AutoMovieEnvironmentSite.opening({
        ...installation, cut: [[-0.5, 0], [-0.5, 2], [0.5, 2], [0.5, 0]],
      }));
      const result = owner.environment.compile({
        type: "environment", id: "town", entries: [],
        space: { type: "space", id: "pair", places: [], children: [
          { name: "near", space: near, frame: at(0) },
          { name: "other", space: other, frame: at(20) },
        ] },
      });
      assert.ok(result.value);
      const layers = owner.environment.spaceLayers(result.value);
      assert.ok(layers.success, JSON.stringify(!layers.success && layers.errors));
      return {
        openings: layers.value.flatMap((layer) => layer.openings.map(({ id }) => [layer.id, id])),
        errors: result.success ? [] : result.errors,
      };
    };
    const sound = read(1, 2);
    assert.deepEqual(sound.errors, []);
    assert.equal(sound.openings.length, 2);
    for (const [width, height] of [[-1, 2], [1, -2], [0, 2], [1, 0], [-1, -2], [0, 0]] as const) {
      const rejected = read(width, height);
      assert.deepEqual(rejected.errors.map(({ segments }) => segments.slice(-2)), [
        ...(height <= 0 ? [["cut", "height"]] : []),
        ...(width <= 0 ? [["cut", "width"]] : []),
      ]);
      assert.deepEqual(rejected.openings, [sound.openings[1]]);
      using fresh = new AutoMovieCompiler();
      assert.deepEqual(read(width, height, fresh), rejected);
    }
    assert.deepEqual(read(1, 2), sound);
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
    const named = 'import { AutoMovieEnvironmentOpening as Opening } from "@automovie/environments";';
    const planted = new Map([
      ["other.ts", named + ' Opening.betweenRoomsLater({}); "AutoMovieEnvironmentOpening.betweenRooms({})";'],
      ["shadow.ts", named + ' function f(Opening) { Opening.betweenRooms({}); } // Opening.betweenRooms({})'],
      ["object.ts", named + ' const AutoMovieEnvironmentOpening = local; AutoMovieEnvironmentOpening.betweenRooms({});'],
      ["reader.ts", named + " Opening.betweenRooms({}); Opening.betweenRooms({});"],
      ["local.ts", named + " const { betweenRooms: open } = Opening; open({});"],
      ["alias.ts", named + " const cut = Opening.betweenRooms; cut({});"],
      ["module.ts", 'import * as env from "@automovie/environments"; env.AutoMovieEnvironmentOpening.betweenRooms({});'],
    ]);
    const expected = (files: string[]) => Object.fromEntries(names.map((name) => [
      name, name === "AutoMovieEnvironmentOpening.betweenRooms" ? files : [],
    ]));
    assert.deepEqual(callers(names, planted), expected(["alias.ts", "local.ts", "module.ts", "reader.ts"]));
    planted.set("reader.ts", named + " const unused = Opening.betweenRooms;");
    assert.deepEqual(callers(names, planted), expected(["alias.ts", "local.ts", "module.ts"]));
  });

  for (const [name, { base, choices, stand }] of entries) {
    test("compiles the base request of " + name, () => {
      const plain = stand(base);
      assert.deepEqual(stand({ ...base }), plain);
    });
    for (const [key, value] of Object.entries(choices))
      test("checks the effect of " + name + "." + key, () => {
        const changed = name === "AutoMovieEnvironmentSite.opening" && key === "cut"
          ? polygon : { ...base, [key]: value };
        const before: readonly unknown[] = stand(base, key);
        const after: readonly unknown[] = stand(changed, key);
        if (["location", "layoutId", "minimumViewingDistance", "northBearingDeg", "controlLimits", "axes", "unlocking"].includes(key)) {
          assert.deepEqual(after[1], before[1], "Rest geometry must stay fixed");
          if (key === "location") {
            assert.deepEqual(before[0], []);
            assert.deepEqual(after[0], [value]);
          } else if (key === "unlocking") {
            assert.deepEqual(before[0], Array(2).fill([-0.35, -0.175, 0.175, 0.35]));
            assert.deepEqual(after[0], Array(2).fill([-0.25, -0.125, 0.125, 0.25]));
          } else {
            if (key === "layoutId") assert.notEqual(before[0], value);
            else assert.equal(before[0], undefined);
            assert.deepEqual(after[0], value);
          }
        } else assert.notDeepEqual(after, before, name + "." + key);
        if (key === "ways" && name === "AutoMovieEnvironmentFeature.model") assert.deepEqual(after, [4, 4]);
        if (key === "ways" && name === "AutoMovieEnvironmentSpace.compose") {
          assert.deepEqual(before, [{ x: 2, y: 0, z: 0 }]);
          assert.deepEqual(after, [{ x: 0, y: 0, z: 2 }]);
        }
        if (key === "links") {
          assert.deepEqual(after.slice(0, before.length), before);
          assert.deepEqual(after.slice(before.length).map((edge) => Array.isArray(edge) && edge[2]), [6, 6]);
        }
        if (key === "choices") assert.deepEqual(after, [...before, ["mobile"]]);
        if (key === "lightSets") assert.deepEqual(after, ["night"]);
        if (key === "placement") assert.deepEqual(after, [value]);
        if (key === "ports") {
          assert.deepEqual(before, [3]);
          assert.deepEqual(after, [-3]);
        }
        if (key === "draw" || key === "bindings" || key === "values") {
          assert.deepEqual(before, [0.5]);
          assert.deepEqual(after, [key === "draw" ? 1.5 : key === "bindings" ? 2 : 1]);
        }
        if (key === "weight") {
          assert.equal(after.length, 12);
          assert.ok(after.filter((id) => id === "stem").length > before.filter((id) => id === "stem").length);
        }
        using fresh = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024, brands: types });
        const cold = stand(changed, key, fresh);
        const restored = stand(base, key);
        assert.deepEqual(cold, after, name + "." + key + " fresh");
        assert.deepEqual(restored, before, name + "." + key + " undo");
      });
  }
});
