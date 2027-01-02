import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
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
import { routeCart } from "./place-changes/routeCart";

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
  gap: 0.15, landingDepth: 1.5, unlocking: 0.35, build: { wall: 0.05, slab: 0.05, pit: 0.25, overhead: 0.5 },
} as const;
const layout ={ id: "hall", type: "environment", entries: [] } as const;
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
const axes = { gate: ["closed", "open"] } as const;
const gateEntries = {
  ...extra, entries: [...hallEntries, orchard, ...extra.entries],
  frame: transform, axes, choices: { gate: "open" },
};
const landscape = { entries: [...hallEntries, orchard], choices: { gate: "closed" }, seed: 19 };
/** Stands only while the gate of its layout is open. */
const mobile = { ...extra.entries[0]!, id: "mobile", when: { axis: "gate", option: "open" } } as const;
const limits = [{
  id: "airlock", maxActive: 1, members: ["start", "end"].map((id) => ({
    thing: [id] as const, control: "swing", active: [10, 90] as const,
  })),
}];
const screenSight = [{ id: "privacy", from: ["start"], to: ["end"], bound: "at-most", share: 0 }] as const;
const walk = [{ id: "walk", from: ["start"], to: ["end"] }] as const;

/** Add the conditional entry to a layout space only when its choices are varied. */
function gated<P extends { readonly entries?: readonly IAutoMovieEnvironmentEntry[] }>(
  compose: (props: P) => IAutoMoviePartSpace,
): (props: P, option?: string) => IAutoMoviePartSpace {
  return (props, option) => compose(option === "choices"
    ? { ...props, entries: [...props.entries ?? [], mobile] } : props);
}

function yard(props: Parameters<typeof environments.AutoMovieEnvironmentLayout.create>[0], option?: string) {
  const entries = [door("start", -3), door("end", 3)].map(({ placement }) => ({
    id: placement.name, type: "place",
    place: { offset: { x: placement.frame.xyz[0], y: 0, z: 0 } },
    content: { type: "object", model: placement.use },
  }) as const);
  return environments.AutoMovieEnvironmentLayout.create({
    ...props,
    entries: option === "seed" ? [orchard] : option === "choices"
      ? [...props.entries, mobile]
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
      runs: "tip", call: { model: { part: plainBox([0.05, 0.1, 0.02]) }, y: 1 },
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
    terrain: composition(gated(environments.AutoMovieEnvironmentSite.terrain), { ...landscape, id: "bank", terrain }, { ...gateEntries, terrainId: "ground" }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
    ]),
    passage: composition(gated(environments.AutoMovieEnvironmentSite.passage), {
      ...landscape, id: "route", entries: [...banks, ...landscape.entries], passages: [{ id: "walk", passage }],
    }, { ...gateEntries, entries: [...banks, ...gateEntries.entries] }),
  },
  AutoMovieEnvironmentStructure: {
    building: composition(gated(environments.AutoMovieEnvironmentStructure.building), { ...landscape, id: "house", building }, { ...gateEntries, buildingId: "west" }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
    ]),
    lift: composition(gated(environments.AutoMovieEnvironmentStructure.lift), { ...landscape, id: "shaft", lift }, { ...gateEntries, liftId: "cab" }),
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
    }, ["packages/motions/src/executable/cases/staged/composedSettings.test.ts"]),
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
    }, { overrides: { stand: { type: "at", at: { x: 1, z: 0 } } } }),
    roomSpace: composition(environments.AutoMovieEnvironmentRoom.roomSpace, {
      id: "floor", layout: hallLayout, pieces: [{ name: "chair", frame: at(1), part: block }],
    }, { layout: { ...layout, id: "second" }, openings, children: [west] }, [
      "packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts",
    ]),
    furnishedRoom: composition(environments.AutoMovieEnvironmentRoom.furnishedRoom, {
      room, pieces: [fixture], rows: [{ id: "row", count: 1, aisle: 1, pieces: [fixture] }],
    }, {
      absent: ["stand"],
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
    compose: composition((props: environments.AutoMovieEnvironmentGround.IProps, option) =>
      environments.AutoMovieEnvironmentGround.compose(option === "choices" ? {
        ...props, landmarks: [...props.landmarks, {
          point: { id: "mobile", at: { x: 3, z: 1 } }, by: ["foot"], content: mobile.content, when: mobile.when,
        }],
      } : props), {
      id: "yard", terrain: plantedParcel(4), seed: 5, choices: { gate: "closed" },
      paths: [], landmarks: [{
        point: { id: "post", at: { x: 1, z: 1 } },
        by: ["foot"],
        content: { type: "object", model: { part: block } },
      }],
    }, { seed: 19, frame: transform, axes, choices: { gate: "open" }, location }),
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

test("Site.opening retargets a supplied door and respects its mount and controls", () => {
  using owner = new AutoMovieCompiler();
  const part = plainDoor();
  const doorPart = {
    ...part,
    ports: { ...part.ports, jamb: { use: "sill", name: "left" } },
    joins: {
      ...part.joins,
      right: {
        type: "slide" as const, from: { use: "sill", name: "right" }, to: { use: "right", name: "middle" },
        range: [0, 0.1] as const, home: 0,
      },
    },
    controls: { ...part.controls, turn: { joint: "swing" }, slide: { joint: "right" } },
  };
  const ref = { type: "reference", target: "part-model", id: "door" } as const;
  assert.ok(owner.parts.replace([{ id: "door", type: "part-model", root: { part: doorPart } }]).success);
  const layout: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "floor", entries: [{
      id: "house", type: "place",
      content: environments.AutoMovieEnvironmentBuilding.building({
        wallThickness: 0.15, slabThickness: 0.1, finish,
        levels: [{
          id: "ground", height: 3, rooms: [hall, { id: "next", outline: { ...hall.outline, x: 6 } }],
          openings: ["east", "west"].map((id, index) => environments.AutoMovieEnvironmentOpening.betweenRooms({
            id, kind: "passage", from: "hall", to: "next", width: 1, height: 2,
            along: { align: "center", offset: index ? 1 : -1 },
          })),
        }],
      }),
    }],
  };
  const install = (use: environments.AutoMovieEnvironmentSite.IPartSlot, name: string, mount: string, control: string) => {
    const path = ["house", "ground", name] as const;
    const opening = environments.AutoMovieEnvironmentSite.opening({ path, use, width: 1, height: 2, mount, controls: [control] });
    const result = owner.environment.compile({
      type: "environment", id: "house", entries: [], space: { ...doorway(opening), layout },
    });
    assert.ok(result.value);
    const fixture = owner.environment.fixture({ environment: result.value, path });
    const drawn = owner.environment.display(result.value);
    assert.ok(drawn.value);
    return {
      jointIds: fixture.value?.jointIds, frame: fixture.value?.frame,
      drawings: result.value.placements.map(({ frame, path }) => ({ frame, path })),
      errors: result.success ? [] : result.errors.map(({ segments, reason }) => ({ segments, reason })),
    };
  };
  const first = install(doorPart, "east", "mount", "swing");
  assert.deepEqual(first.errors, []);
  assert.ok(first.frame);
  for (const use of [{ part: doorPart }, ref, { part: ref }]) assert.deepEqual(install(use, "east", "mount", "swing"), first);
  const west = install(ref, "west", "mount", "swing");
  assert.deepEqual(west.errors, []);
  assert.notDeepEqual(west.frame, first.frame);
  const alternate = install(ref, "east", "jamb", "swing");
  assert.deepEqual(alternate.errors, []);
  assert.notDeepEqual(alternate.drawings, first.drawings);
  const turn = install(ref, "east", "mount", "turn");
  assert.deepEqual(turn.errors, []);
  assert.ok(first.jointIds?.length);
  assert.deepEqual(turn.jointIds, first.jointIds);
  assert.deepEqual(turn.drawings, first.drawings);
  const slide = install(ref, "east", "mount", "slide");
  assert.deepEqual(slide.errors, []);
  assert.ok(slide.jointIds?.length);
  assert.notDeepEqual(slide.jointIds, first.jointIds);
  assert.ok(install(ref, "east", "mount", "missing").errors.some(({ segments }) => segments.includes("controls")));
  assert.ok(install(ref, "east", "missing", "swing").errors.some(({ segments }) => segments.includes("mount")));
  assert.deepEqual(install(ref, "east", "mount", "swing"), first);
});

test("Site.passage carries the public finish and direction through the fitted span", () => {
  using owner = new AutoMovieCompiler();
  const read = (direction: "from-to" | "both", metallic: number) => {
    const space = environments.AutoMovieEnvironmentSite.passage({
      id: "route", entries: banks,
      passages: [{ id: "walk", passage: { ...passage, direction, finish: { metallic, roughness: 0.4 } } }],
    });
    return { links: catalogReading(owner, space, "links"), materials: catalogReading(owner, space, "finish") };
  };
  const first = read("both", 0);
  assert.equal(first.links.length, 2);
  assert.equal(read("from-to", 0).links.length, 1);
  assert.notDeepEqual(read("both", 0.75).materials, first.materials);
  assert.deepEqual(read("both", 0), first);
});

test("Track.carrier binds named entrances and direct joints at the requested open pose", () => {
  using owner = new AutoMovieCompiler();
  const read = (session: AutoMovieCompiler, open: boolean, angle: number, entrance?: string) => {
    const content = environments.AutoMovieEnvironmentTrack.carrier({
      way: { direction: { x: 0, y: 1, z: 0 }, before: 1, after: 1 },
      cars: [{
        id: "cab", model: plainDoor(), rest: "door", open, values: { swing: angle },
        ...entrance === undefined ? { joints: ["swing"] } : { entrances: { front: { site: "gate", joints: ["swing"] } } },
      }],
      stops: [{
        id: "door", at: 0, gap: 0.15, landing: { thickness: 0.1, depth: 1.5, finish },
        ...entrance === undefined ? { site: "gate" } : { type: "entrance" as const, entrance },
      }],
    });
    const result = session.environment.compile({
      id: "base", type: "environment", entries: [{ id: "lift", type: "place", content }],
    });
    assert.ok(result.value);
    const drawings = session.environment.display(result.value);
    assert.ok(drawings.value);
    return {
      poses: drawings.value.flatMap(({ model }) => model.parts.map(({ transform }) => transform)),
      errors: result.success ? [] : result.errors.map(({ segments, reason }) => ({ segments, reason })),
    };
  };
  const closed = read(owner, false, 60);
  const open = read(owner, true, 60);
  assert.deepEqual(open.errors, []);
  assert.deepEqual(closed.errors, []);
  assert.notDeepEqual(open.poses, closed.poses);
  assert.notDeepEqual(open.poses, read(owner, true, 30).poses);
  assert.deepEqual(read(owner, true, 60, "front"), open);
  assert.ok(read(owner, true, 60, "absent").errors.some(({ segments }) => segments.includes("entrance")));
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(fresh, true, 60, "front"), open);
  assert.deepEqual(read(owner, false, 60), closed);
});

test("Track.carrier retains inline model declarations and registered non-part references", () => {
  using owner = new AutoMovieCompiler();
  const model = {
    type: "model", id: "box", name: "box", draw: { family: "box", units: {} },
    parts: [{ id: "body", shape: { type: "box", width: 1, height: 1, depth: 1 } }], physics: null,
  } as const;
  assert.ok(owner.add(model).success);
  const read = (source: environments.AutoMovieEnvironmentTrack.ICar["model"]) => {
    const carrier = environments.AutoMovieEnvironmentTrack.carrier({
      way: { direction: { x: 0, y: 0, z: 1 } }, cars: [{ id: "cab", model: source, rest: 3 }],
    });
    assert.equal(carrier.cars[0]!.model, source);
    return catalogReading(owner, carrier);
  };
  const inline = read(model);
  assert.ok(inline.length);
  assert.deepEqual(read({ type: "reference", target: "model", id: "box" }), inline);
  const scene = owner.model.product("box", { type: "scene" });
  assert.ok(scene.success);
  const { id: _id, ...asset } = scene.value;
  const supplied = { type: "supplied-model", id: "decoded", source: { type: "asset", model: asset } } as const;
  assert.ok(owner.add(supplied).success);
  assert.deepEqual(read(supplied), inline);
  assert.deepEqual(read({ type: "reference", target: "supplied-model", id: "decoded" }), inline);
});

for (const kind of ["Feature", "Site"] as const)
  test(kind + ".terrain takes the terrain fields from a reused tagged parcel", () => {
    using owner = new AutoMovieCompiler();
    const read = (session: AutoMovieCompiler, tagged: boolean, width: number) => {
      const parcel = { ...plantedParcel(3), width };
      const slab = { ...parcel, type: "mass", height: 1, outline: hall.outline } as const;
      const land = tagged ? slab : parcel;
      const result = session.environment.compile({
        id: "yard", type: "environment", seed: 42,
        ...kind === "Feature" ? { entries: [{
          type: "place" as const, id: "land", content: environments.AutoMovieEnvironmentFeature.terrain(land),
        }] } : {
          entries: [], space: environments.AutoMovieEnvironmentSite.terrain({ id: "bank", terrain: land, seed: 42 }),
        },
      });
      assert.ok(result.success, JSON.stringify(!result.success && result.errors));
      const plants = session.environment.instances(result.value);
      const display = session.environment.display(result.value);
      assert.ok(plants.success && display.success);
      return {
        transforms: plants.value.flatMap(({ transforms }) => transforms),
        shapes: display.value.flatMap(({ model }) => model.parts.map(({ geometry }) => geometry)),
        warnings: result.warnings ?? [],
      };
    };
    const before = read(owner, false, 20);
    assert.equal(before.transforms.length, 3);
    const same = read(owner, true, 20);
    assert.deepEqual(same, before);
    const wider = read(owner, true, 24);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(wider, read(fresh, true, 24));
    assert.notDeepEqual(wider.shapes, before.shapes);
    assert.deepEqual(read(owner, false, 20), before);
  });

test("Feature.tree takes only dimensions from a reused species size profile", () => {
  using owner = new AutoMovieCompiler();
  const read = (session: AutoMovieCompiler, reuse: boolean, height: number) => {
    const sizes = { stature: 2, heights: { least: height, most: height }, trunks: { least: 0.2, most: 0.2 } };
    const other = { ...sizes, id: "other", turn: false, model: { part: plainBox([1, 5, 1]) }, trunk: 1 };
    const species = environments.AutoMovieEnvironmentFeature.tree({
      id: "stem", trunk: 0.2, model: { part: plainBox([0.2, 2, 0.2], { mount: "base" }) },
      varied: reuse ? other : sizes,
    });
    const parcel = plantedParcel(3);
    const result = session.environment.compile({
      type: "environment", id: "copse", seed: 42, entries: [{ type: "place", id: "land", content: {
        ...parcel, type: "terrain", plantings: [{ ...parcel.plantings![0]!, species: [species] }],
      } }],
    });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    const plants = session.environment.instances(result.value);
    assert.ok(plants.success);
    return plants.value.flatMap(({ transforms }) => transforms);
  };
  const before = read(owner, false, 2);
  assert.equal(before.length, 3);
  assert.deepEqual(read(owner, true, 2), before);
  const taller = read(owner, true, 3);
  assert.notDeepEqual(taller, before);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(fresh, true, 3), taller);
  assert.deepEqual(read(owner, false, 2), before);
});

test("Feature.tree uses a part base and preserves independent model sources", () => {
  using owner = new AutoMovieCompiler();
  const shape = {
    type: "model", id: "sapling", name: "sapling", draw: { family: "stem", units: {} },
    parts: [{ id: "stem", shape: { type: "box", width: 0.2, height: 2, depth: 0.2 } }], physics: null,
  } as const;
  assert.ok(owner.add(shape).success);
  const read = (model: environments.AutoMovieEnvironmentFeature.ITreeSpecies["model"]) => {
    const species = environments.AutoMovieEnvironmentFeature.tree({ id: "stem", trunk: 0.2, model });
    if (!("part" in model)) assert.equal(species.model, model);
    const parcel = plantedParcel(3);
    const result = owner.environment.compile({
      type: "environment", id: "copse", seed: 42,
      entries: [{ type: "place", id: "land", content: {
        ...parcel, type: "terrain", plantings: [{ ...parcel.plantings![0]!, species: [species] }],
      } }],
    });
    assert.ok(result.value);
    return {
      planted: owner.environment.instances(result.value).value?.map(({ transforms }) => transforms),
      errors: result.success ? [] : result.errors.map(({ reason, segments }) => ({ reason, segments })),
    };
  };
  const part = { part: plainBox([0.2, 2, 0.2], { mount: "base" }) };
  const first = read(part);
  assert.deepEqual(first.errors, []);
  assert.equal(first.planted?.[0]?.length, 3);
  const missing = read({ part: plainBox([0.2, 2, 0.2]) });
  assert.ok(missing.errors.some(({ reason }) => reason.includes("base")), JSON.stringify(missing.errors));
  const model = read(shape);
  assert.deepEqual(model.errors, []);
  assert.equal(model.planted?.[0]?.length, 3);
  assert.deepEqual(read({ type: "reference", target: "model", id: shape.id }), model);
  assert.deepEqual(read(part), first);
});

test("Feature.demand composes matching port, site and control roles through a placed part", () => {
  using owner = new AutoMovieCompiler();
  const good = {
    ports: { mount: { accepts: "base" } }, sites: { way: { surface: "patch" } },
    controls: { swing: { unit: "degrees" } },
  } as const;
  const bad = {
    ports: { mount: { accepts: "support" } }, sites: { way: { surface: "point" } },
    controls: { swing: { unit: "m" } },
  } as const;
  const read = (own: typeof good | typeof bad, demand: typeof good | typeof bad) => {
    const use = environments.AutoMovieEnvironmentFeature.demand({
      model: { part: plainDoor(), slot: { demand: own } }, demand,
    });
    const result = owner.environment.compile({
      type: "environment", id: "hall", entries: [{
        type: "place", id: "door", content: environments.AutoMovieEnvironmentFeature.model({ model: use }),
      }],
    });
    assert.ok(result.value?.placements.some(({ path }) => path[0] === "door"));
    return result.success ? [] : result.errors.map(({ reason, segments }) => ({ reason, segments }));
  };
  assert.deepEqual(read(bad, good), []);
  const failures = read(good, bad);
  for (const name of ["mount", "way", "swing"])
    assert.ok(failures.some(({ reason, segments }) => reason.includes(name) || segments.includes(name)), JSON.stringify(failures));
  assert.deepEqual(read(bad, good), []);
});

test("Site.passage retains both directed links of each remaining crossing after edits", () => {
  using owner = new AutoMovieCompiler();
  const read = (session: AutoMovieCompiler, names: readonly string[], broken = false) => {
    const space = environments.AutoMovieEnvironmentSite.passage({
      id: "ways", entries: [...banks, { ...banks[0]!, id: "other", place: { offset: { x: 5, y: 0, z: 0 } } }],
      passages: names.map((id) => ({
        id, passage: { ...passage, from: [id === "west" ? "near" : broken ? "absent" : "other"], direction: "both" },
      })),
    });
    const result = session.environment.compile({ type: "environment", id: "site", entries: [], space });
    const errors = result.success ? [] : result.errors;
    assert.ok(result.value);
    assert.deepEqual(result.warnings ?? [], []);
    assert.deepEqual(errors.map(({ kind, segments, reason }) => [kind, segments, reason]), broken ? [
      ["placement", ["space", "layout", "entries", "east", "content", "from"], 'Unknown anchor ["absent"]'],
    ] : [], JSON.stringify(errors));
    const graph = session.environment.routeGraph(result.value);
    assert.ok(graph.success);
    assert.deepEqual(graph.warnings ?? [], []);
    return graph.value.links.map(({ connectorId, from, to }) => ({ connectorId, from, to }));
  };
  const first = read(owner, ["west", "east"]);
  assert.equal(first.length, 4);
  const kept = first.filter(({ connectorId }) => connectorId.split("/").includes("west"));
  assert.equal(kept.length, 2);
  assert.notEqual(kept[0]!.from, kept[0]!.to);
  assert.deepEqual([kept[0]!.from, kept[0]!.to], [kept[1]!.to, kept[1]!.from]);
  using clean = new AutoMovieCompiler();
  assert.deepEqual(read(owner, ["west", "east"], true), kept);
  assert.deepEqual(read(clean, ["west", "east"], true), kept);
  assert.deepEqual(read(owner, ["west", "east"]), first);
  for (const names of [["east", "west"], ["east"], ["west"], ["west", "east"]]) {
    using fresh = new AutoMovieCompiler();
    const next = read(owner, names);
    assert.deepEqual(next, read(fresh, names));
    assert.equal(next.length, 2 * names.length);
    for (const name of names) {
      const kept = first.filter(({ connectorId }) => connectorId.split("/").includes(name));
      assert.equal(kept.length, 2, JSON.stringify(first));
      assert.deepEqual(next.filter(({ connectorId }) => connectorId.split("/").includes(name)), kept);
    }
  }
});

describe("public feature inputs", () => {
  function read(owner: AutoMovieCompiler, content: IAutoMovieEnvironmentContent) {
    const api = owner.environment;
    const result = api.compile({
      id: "place", type: "environment", seed: 11, entries: [{ type: "place", id: "unit", content }],
    });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    const display = api.display(result.value);
    const world = api.collisionWorld(result.value);
    const props = api.props(result.value);
    const anchors = api.anchors(result.value);
    assert.ok(display.success && world.success && props.success && anchors.success);
    return {
      materials: display.value.flatMap(({ model }) => model.materials.map(({ name, baseColor, metallic, roughness }) =>
        ({ name, color: baseColor.hex, metallic, roughness }))),
      shapes: display.value.flatMap(({ model }) => model.parts.map(({ geometry }) => geometry)),
      surfaces: [...world.value.anchored, ...world.value.movable].map(({ material }) => material?.id),
      solids: [...world.value.anchored, ...world.value.movable].map(({ bounds }) => bounds),
      paths: result.value.placements.map(({ path }) => path),
      anchors: anchors.value.map(({ path }) => path),
      props: props.value.map(({ modelRef, placement }) => ({ modelRef, placement })),
    };
  }

  test("Building.building changes only the requested thickness or finish", () => {
    using owner = new AutoMovieCompiler();
    const base = CATALOG.AutoMovieEnvironmentBuilding.building.base;
    const make = (edit: Partial<typeof base>) => environments.AutoMovieEnvironmentBuilding.building({ ...base, ...edit });
    const before = read(owner, make({}));
    for (const change of [{ wallThickness: 0.27 }, { slabThickness: 0.24 }, { finish: { ...finish, color: "#113355" } }]) {
      using fresh = new AutoMovieCompiler();
      const shot = read(owner, make(change));
      assert.deepEqual(shot, read(fresh, make(change)));
      assert.deepEqual(shot.paths, before.paths);
      if (change.finish) {
        assert.notDeepEqual(shot.materials, before.materials);
        assert.deepEqual(shot.solids, before.solids);
      } else {
        assert.notDeepEqual(shot.solids, before.solids);
        assert.notDeepEqual(shot.shapes, before.shapes);
      }
      assert.deepEqual(read(owner, make({})), before);
    }
  });

  test("Feature.finish retains swatch, material and explicit factors and rejects an invalid share", () => {
    using owner = new AutoMovieCompiler();
    const make = (color: string, metallic?: number) => ({
      type: "mass" as const, outline: hall.outline, height: 1,
      finish: environments.AutoMovieEnvironmentFeature.finish({
        color, stated: { material: "wood", roughness: 0.3, ...(metallic === undefined ? {} : { metallic }) },
      }),
    });
    const before = read(owner, make("#223344"));
    const changed = read(owner, make("#995533"));
    assert.notDeepEqual(changed.materials, before.materials);
    assert.deepEqual(changed.solids, before.solids);
    const metal = read(owner, make("#223344", 0.6));
    assert.ok(metal.materials.some((item) => item.metallic === 0.6 && item.roughness === 0.3));
    const mass = make("#223344");
    const steel = read(owner, { ...mass, finish: environments.AutoMovieEnvironmentFeature.finish({
      color: "#223344", stated: { material: "steel", roughness: 0.3 },
    }) });
    assert.ok(steel.surfaces.includes("steel") && before.surfaces.includes("wood"), JSON.stringify(steel.surfaces));
    const fault = owner.environment.compile({
      type: "environment", id: "place", entries: [
        { type: "place", id: "unit", content: make("#223344", 2) },
        { type: "place", id: "neighbor", place: { offset: { x: 20, y: 0, z: 0 } }, content: mass },
      ],
    });
    assert.ok(!fault.success && fault.errors.some(({ segments }) => segments.includes("metallic")), JSON.stringify(!fault.success && fault.errors));
    assert.ok(fault.value);
    assert.ok(fault.value.placements.some(({ path }) => path[0] === "neighbor"));
    assert.ok(owner.environment.display(fault.value).value?.some(({ placement }) => placement.includes("neighbor")));
    assert.deepEqual(read(owner, mass), before);
  });

  for (const kind of ["prop", "model"] as const)
    test("Feature." + kind + " replaces supplied geometry without changing the owner or its anchors", () => {
      using owner = new AutoMovieCompiler();
      const make = (width: number) => {
        const model = { part: plainBox([width, 1, 1]) };
        return kind === "prop"
          ? environments.AutoMovieEnvironmentFeature.prop({ model, modelRef: "stand" })
          : environments.AutoMovieEnvironmentFeature.model({ model, anchors: { entry: transform } });
      };
      const before = read(owner, make(1));
      const after = read(owner, make(2));
      using fresh = new AutoMovieCompiler();
      assert.deepEqual(after, read(fresh, make(2)));
      assert.deepEqual(after.paths, before.paths);
      assert.deepEqual(after.anchors, before.anchors);
      assert.deepEqual(after.props, before.props);
      if (kind === "prop") assert.equal(after.props[0]?.modelRef, "stand");
      assert.notDeepEqual(after.shapes, before.shapes);
      assert.notDeepEqual(after.solids, before.solids);
      assert.deepEqual(read(owner, make(1)), before);
    });

  test("Feature.terrain carries width, depth, relief, finish and refinement tolerance", () => {
    using owner = new AutoMovieCompiler();
    const make = environments.AutoMovieEnvironmentFeature.terrain;
    const base = read(owner, make(terrain));
    const rolling = {
      ...terrain, relief: { type: "noise", amplitude: 0.4, wavelength: 9, octaves: 1, roughness: 0.5 },
    } as const;
    for (const change of [{ ...terrain, width: 24 }, { ...terrain, depth: 16 }, rolling]) {
      const after = read(owner, make(change));
      assert.notDeepEqual(after.shapes, base.shapes);
      assert.notDeepEqual(after.solids, base.solids);
    }
    assert.notDeepEqual(read(owner, make({ ...terrain, finish: lane.finish })).materials, base.materials);
    const coarse = make({ ...rolling, tolerance: 0.3 });
    using fresh = new AutoMovieCompiler();
    const coarser = read(owner, coarse);
    assert.deepEqual(coarser, read(fresh, coarse));
    assert.notDeepEqual(coarser.shapes, read(owner, make(rolling)).shapes);
    assert.deepEqual(read(owner, make(terrain)), base);
  });

  test("Site.terrain keeps the layout identifier and reports a duplicate ground entry", () => {
    using owner = new AutoMovieCompiler();
    const make = (id: string, width: number) => environments.AutoMovieEnvironmentSite.terrain({
      id, terrain: { ...terrain, width },
    });
    const left = make("left", 20);
    const right = make("right", 20);
    assert.deepEqual([left.id, left.layout?.id, right.id, right.layout?.id], ["left", "left-layout", "right", "right-layout"]);
    const before = catalogReading(owner, left);
    assert.deepEqual(catalogReading(owner, right), before);
    assert.notDeepEqual(catalogReading(owner, make("left", 24)), before);
    const faulty = environments.AutoMovieEnvironmentSite.terrain({
      id: "left", terrain, terrainId: "near", entries: banks,
    });
    const result = owner.environment.compile({ type: "environment", id: "town", entries: [], space: faulty });
    assert.ok(!result.success && result.errors.some(({ kind, value }) => kind === "duplicate" && value === "near"));
    assert.deepEqual(catalogReading(owner, left), before);
  });
});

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

  test("furnishedRoom keeps a row member named like an absent support", () => {
    const { base, stand } = CATALOG.AutoMovieEnvironmentRoom.furnishedRoom;
    const lamp = {
      id: "lamp", model: plainBox([0.1, 0.1, 0.1]),
      relation: { type: "on", piece: "stand", site: "top" },
    } as const;
    const request = (filled: boolean, count = 1): environments.AutoMovieEnvironmentRoom.IProps => ({
      ...base,
      absent: filled ? [] : ["stand"],
      pieces: filled ? [fixture, lamp] : [lamp],
      rows: [{ id: "row", count, aisle: 1, pieces: [fixture] }],
    });
    const read = (owner: AutoMovieCompiler, filled: boolean) => stand(request(filled), "absent", owner);
    const row = ["unit", "row-1", "stand"];
    const full = read(compiler, true);
    assert.deepEqual(full, [[], [["unit", "stand"], ["unit", "lamp"], row]]);
    const placed = stand(request(true));
    const empty = read(compiler, false);
    assert.deepEqual(empty, [[], [row]]);
    assert.deepEqual(stand(request(false)), [placed[2]]);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(read(fresh, false), empty);
    assert.deepEqual(stand(request(false), undefined, fresh), [placed[2]]);
    assert.deepEqual(read(compiler, true), full);
    assert.deepEqual(stand(request(true)), placed);
    for (const count of [0, 1.5]) {
      using clean = new AutoMovieCompiler();
      const invalid = stand(request(true, count), "absent", compiler);
      assert.deepEqual(invalid, [
        [["placement", ["entries", "unit", "content", "rows", "row", "count"], count]],
        [["unit", "stand"], ["unit", "lamp"]],
      ]);
      assert.deepEqual(stand(request(true, count), "absent", clean), invalid);
      assert.deepEqual(stand(request(true)), placed);
    }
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

  test("Network.compose requires the travel manner of each section in both directions", () => {
    const space = environments.AutoMovieEnvironmentNetwork.compose({
      id: "transfer", nodes: [west, middle, east],
      links: [
        { ...detour[0], width: 1, height: 2, support: "floor" },
        { ...detour[1], width: 1, height: 2, support: "carrier" },
      ],
    });
    const declaration = environments.AutoMovieEnvironmentLayout.create({ id: "town", entries: [], space });
    const read = (owner: AutoMovieCompiler, reverse: boolean, ride: boolean) => {
      const made = owner.environment.compile(declaration);
      assert.ok(made.success, JSON.stringify(!made.success && made.errors));
      const graph = owner.environment.routeGraph(made.value);
      assert.ok(graph.success);
      const endpoints = ["town/west/wait", "town/east/wait"];
      if (reverse) endpoints.reverse();
      const route = owner.environment.linkRoute({
        environment: made.value, from: endpoints[0]!, to: endpoints[1]!,
        body: {
          ...routeCart(0.25, 0.5),
          ...(ride ? { manners: [{ id: "ride", support: "carrier" as const }] } : {}),
        },
      });
      assert.deepEqual(owner.environment.routeGraph(made.value), graph);
      if (!route.success) {
        assert.equal(route.value, null);
        return route.errors.map(({ kind }) => kind);
      }
      assert.equal(route.value.length, 4);
      return route.value.pieces.map(({ connectorId, manner }) => [connectorId, manner]);
    };
    for (const reverse of [false, true]) {
      const expected = [["first", undefined], ["last", "ride"]];
      if (reverse) expected.reverse();
      for (const ride of [true, false, true]) {
        using fresh = new AutoMovieCompiler();
        const result = read(compiler, reverse, ride);
        assert.deepEqual(result, ride ? expected : ["missing-manner"]);
        assert.deepEqual(read(fresh, reverse, ride), result);
      }
    }
  });

  test("Network.compose routes the load by width, headroom and direction through the named ports", () => {
    const read = (owner: AutoMovieCompiler, width: number, height: number, bypass: boolean) => {
      const space = environments.AutoMovieEnvironmentNetwork.compose({
        id: "crossing",
        nodes: [west, { ...middle, frame: { ...at(0), xyz: [0, 0, 1.5] } }, east],
        links: [
          { ...link, width, height, duration: 3, direction: "forward" },
          ...(bypass ? detour.map((edge) => ({ ...edge, width: 1, height: 2.5 })) : []),
        ],
      });
      const result = owner.environment.compile(environments.AutoMovieEnvironmentLayout.create({
        id: "town", entries: [], space,
      }));
      assert.ok(result.success, JSON.stringify(!result.success && result.errors));
      assert.deepEqual(result.warnings ?? [], []);
      const graph = owner.environment.routeGraph(result.value);
      assert.ok(graph.success);
      const direct = graph.value.links.filter(({ connectorId }) => connectorId === "cross");
      assert.deepEqual(direct.map(({ from, to, duration }) => [from, to, duration]),
        [["town/west/wait", "town/east/wait", 3]]);
      const travel = (from: string, to: string) => {
        const route = owner.environment.linkRoute({
          environment: result.value, from, to, body: routeCart(0.375, 1),
        });
        assert.deepEqual(route.warnings ?? [], []);
        if (route.success) return [route.value.length, ...route.value.pieces.map(({ connectorId }) => connectorId)];
        assert.equal(route.value, null);
        return route.errors.map((error) => {
          assert.ok(error.domain === "route");
          return [error.kind, error.connectorId, error.measured, error.bound];
        });
      };
      return [travel("town/west/wait", "town/east/wait"), travel("town/east/wait", "town/west/wait")];
    };
    const back = [5, "last", "first"];
    const first = read(compiler, 0.75, 2, true);
    assert.deepEqual(first, [[4, "cross"], back]);
    for (const [width, height, kind, measured, bound] of [
      [0.625, 2, "width", 0.625, 0.75],
      [0.75, 1.875, "headroom", 1.875, 2],
    ] as const) {
      using fresh = new AutoMovieCompiler();
      const diverted = read(compiler, width, height, true);
      assert.deepEqual(diverted, [[5, "first", "last"], back]);
      assert.deepEqual(read(fresh, width, height, true), diverted);
      using isolated = new AutoMovieCompiler();
      const blocked = read(compiler, width, height, false);
      assert.deepEqual(blocked, [
        [[kind, "cross", measured, bound]], [["disconnected", null, null, null]],
      ]);
      assert.deepEqual(read(isolated, width, height, false), blocked);
      assert.deepEqual(read(compiler, 0.75, 2, true), first);
    }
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

  test("credits imported calls only in the scope where their binding is live", () => {
    const named = 'import { AutoMovieEnvironmentOpening as Opening } from "@automovie/environments";';
    const call = "Opening.betweenRooms({});";
    const name = "AutoMovieEnvironmentOpening.betweenRooms";
    for (const [source, expected] of [
      ["for (const Opening of locals) { " + call + " }", []],
      ["for (const Opening of locals) { " + call + " } " + call, [name]],
      ["for (const Opening in locals) {} " + call, [name]],
      ["for (let Opening = local; ready; ready = false) { " + call + " } " + call, [name]],
      ["function work() { " + call + " function Opening() {} }", []],
      ["function work() { " + call + " const Opening = local; }", []],
      ["{ const Opening = local; " + call + " } " + call, [name]],
      ["let open = Opening.betweenRooms; open = local; open({});", []],
      ["let open = local; open = Opening.betweenRooms; open({});", [name]],
      ["let f = Opening.betweenRooms; function never() { f = local; } f({});", [name]],
      ["let f = local; function never() { f = Opening.betweenRooms; } f({});", []],
      ["let f = Opening.betweenRooms; function nested() { f = local; f({}); }", []],
      ["let f = Opening.betweenRooms; f = f({});", [name]],
      ["function work() { if (false) { var Opening = local; } " + call + " }", []],
      ["function work() { " + call + " for (var Opening of locals) {} }", []],
      ["function work() { { var f = Opening.betweenRooms; } var f; f({}); }", [name]],
      ["function work() { function nested() { var Opening; } " + call + " }", [name]],
      ["function work() { for (var Opening of locals) {} } " + call, [name]],
      ["const forward = Opening; const { betweenRooms: cut } = forward; cut({});", [name]],
    ] as const) {
      assert.deepEqual([...environmentCalls("scope.ts", named + source)], expected, source);
    }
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
        if (["location", "layoutId", "minimumViewingDistance", "northBearingDeg", "controlLimits", "axes"].includes(key)) {
          assert.deepEqual(after[1], before[1], "Rest geometry must stay fixed");
          if (key === "location") {
            assert.deepEqual(before[0], []);
            assert.deepEqual(after[0], [value]);
          } else {
            if (key === "layoutId") assert.notEqual(before[0], value);
            else assert.equal(before[0], undefined);
            assert.deepEqual(after[0], value);
          }
        } else assert.notDeepEqual(after, before, name + "." + key);
        if (key === "absent") {
          assert.deepEqual(before, [[], [["unit", "stand"], ["unit", "row-1", "stand"]]]);
          assert.deepEqual(after, [[["duplicate", ["entries", 0, "content", "absent", 0], "stand"]], before[1]]);
        }
        if (key === "ways" && name === "AutoMovieEnvironmentFeature.model") assert.deepEqual(after, [4, 4]);
        if (key === "ways" && name === "AutoMovieEnvironmentSpace.compose") {
          assert.deepEqual(before, [{ x: 2, y: 0, z: 0 }]);
          assert.deepEqual(after, [{ x: 0, y: 0, z: 2 }]);
        }
        if (key === "links") {
          assert.deepEqual(after.slice(0, before.length), before);
          assert.deepEqual(after.slice(before.length).map((edge) => Array.isArray(edge) && edge[2]), [6, 6]);
        }
        if (key === "choices") {
          // Passages are placed after the entries, so the new object need not be the last one.
          const added = (path: unknown) => Array.isArray(path) && path.length === 1 && path[0] === "mobile";
          assert.deepEqual(after.filter((path) => !added(path)), before);
          assert.equal(after.filter(added).length, 1);
          assert.equal(before.filter(added).length, 0);
        }
        if (key === "lightSets") assert.deepEqual(after, ["night"]);
        if (name === "AutoMovieEnvironmentFeature.terrain" && key === "plantings") {
          assert.deepEqual(before, []);
          assert.equal(after.length, 1);
          const plants = after[0] as readonly { id: string; prototype: string }[];
          assert.deepEqual(plants.map(({ prototype }) => prototype), ["stem", "stem", "stem", "stem"]);
          assert.equal(new Set(plants.map(({ id }) => id)).size, 4);
        }
        if (name === "AutoMovieEnvironmentFeature.terrain" && (key === "paths" || key === "amenities")) {
          const anchors = after as readonly { path: readonly string[]; frame: { position: { x: number; z: number } } }[];
          const added = anchors.filter(({ path }) => path[1] === key);
          assert.deepEqual(added.map(({ path, frame: { position } }) => [path, position.x, position.z]),
            key === "paths" ? [
              [["unit", "paths", lane.id, "start"], 3, 3],
              [["unit", "paths", lane.id, "end"], 3, 12],
            ] : [[["unit", "amenities", "bench"], 3, 4]]);
          assert.deepEqual(anchors.filter(({ path }) => path[1] !== key), before);
        }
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

  test("publishes each missing terrain neighbor at its current border index after edits and undo", () => {
    const { base, stand } = CATALOG.AutoMovieEnvironmentFeature.terrain;
    const read = (owner: AutoMovieCompiler, reverse: boolean) => stand({
      ...base,
      borders: [
        { edge: "maxX", neighbor: reverse ? ["quay", "east"] : ["pier"], neighborEdge: "minX", heightRule: "self" },
        { edge: "minX", neighbor: reverse ? ["pier"] : ["quay", "east"], neighborEdge: "maxX", heightRule: "self" },
      ],
    }, "borders", owner);
    const first = read(compiler, false);
    for (const reverse of [false, true, false]) {
      const current = read(compiler, reverse);
      const [row] = current as readonly {
        findings: readonly { severity: string; producer: string; segments: readonly (string | number)[]; value: unknown; reason: string }[];
      }[];
      const pier = [["pier"], 'Terrain "unit" border references missing neighbor "pier"'];
      const quay = [["quay", "east"], 'Terrain "unit" border references missing neighbor "quay/east"'];
      assert.deepEqual(row!.findings.filter(({ severity }) => severity === "error")
        .map(({ producer, segments, value, reason }) => [producer, segments, value, reason]), [
        ["environment.layout", ["entries", "unit", "content", "borders", 0, "neighbor"], ...(reverse ? quay : pier)],
        ["environment.layout", ["entries", "unit", "content", "borders", 1, "neighbor"], ...(reverse ? pier : quay)],
      ]);
      using fresh = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024, brands: types });
      assert.deepEqual(current, read(fresh, reverse));
      if (!reverse) assert.deepEqual(current, first);
    }
  });
  test("keeps full ordered fault findings and surviving placements, routes and draws fresh, edited and restored", () => {
    const faults = [
      ["AutoMovieEnvironmentFeature.terrain", "borders"],
      ["AutoMovieEnvironmentFeature.terrain", "hollows"],
      ["AutoMovieEnvironmentFeature.tree", "footing"],
      ["AutoMovieEnvironmentRoom.furnishedRoom", "keepClear"],
      ["AutoMovieEnvironmentSite.opening", "passage"],
      ["AutoMovieEnvironmentLayout.create", "openings"],
      ["AutoMovieEnvironmentLayout.create", "couplings"],
      ["AutoMovieEnvironmentLayout.create", "sights"],
    ] as const;
    const expectedErrors = {
      borders: [["environment.layout", ["pier"], []]],
      hollows: [["environment.layout", ["cellar"], []]],
      footing: [["environment.layout", 12, []], ["environment.layout", 0, []]],
      keepClear: [["environment.layout", {
        id: "stand", relation: { type: "at", at: { x: 0, z: 0 } }, model: { part: block }, prop: {},
      }, []]],
      passage: [["model.space", "absent", [["reference", "absent"]]]],
      openings: [["environment.layout", "missing-slab", []]],
      couplings: [["environment.layout", {
        type: "sum", range: { least: 0, most: 0 },
        terms: [
          { coordinate: { thing: ["start"], joint: "absent" }, factor: 1 },
          { coordinate: { thing: ["end"], joint: "swing" }, factor: -1 },
        ],
      }, []]],
      sights: [["environment.sight", [1, 1, 1], []]],
    };
    const warning = {
      kind: "material",
      severity: "warning",
      segments: ["entries", "neighbor", "content", "finish", "roughness"],
      reason: "No roughness is stated by neighbor/finish. Drawn with 0.8, which is no measurement.",
    };
    const expectedDetails: Record<string, {
      readonly findings: readonly unknown[];
      readonly placements: readonly string[];
      readonly links: readonly unknown[];
      readonly draws: readonly string[];
    }> = {
      borders: {
        findings: [
          { kind: "placement", severity: "error", segments: ["entries", "unit", "content", "borders", 0, "neighbor"], reason: 'Terrain "unit" border references missing neighbor "pier"' },
          warning,
        ],
        placements: ["unit", "neighbor/facade"],
        links: [],
        draws: ["site/unit", "site/neighbor/facade"],
      },
      hollows: {
        findings: [
          { kind: "placement", severity: "error", segments: ["entries", "unit", "content", "hollows", 0], reason: 'Unknown hollowing region ["cellar"]' },
          warning,
        ],
        placements: ["unit", "neighbor/facade"],
        links: [],
        draws: ["site/unit", "site/neighbor/facade"],
      },
      footing: {
        findings: [
          { kind: "placement", severity: "error", segments: ["entries", "unit", "content", "plantings", "grove", "count"], reason: "Only 0 plants fit" },
          { kind: "placement", severity: "error", segments: ["entries", "unit", "content", "plantings", "grove", "species", "stem", "footing", "slope"], reason: "79 of the places are left empty: the plant needs 5 to 10 degrees of slope, not 0 at the farthest" },
          warning,
        ],
        placements: ["unit", "neighbor/facade"],
        links: [],
        draws: ["site/unit", "site/neighbor/facade"],
      },
      keepClear: {
        findings: [
          { kind: "placement", severity: "error", segments: ["entries", "unit", "content", "pieces", "stand"], reason: '"stand" enters the area "exit", which stays free, by 0.6999999999999998 m' },
          warning,
        ],
        placements: ["unit/stand", "unit/row-1/stand", "neighbor/facade"],
        links: [],
        draws: ["site/unit/stand", "site/unit/row-1/stand", "site/neighbor/facade"],
      },
      passage: {
        findings: [
          { kind: "dependency", severity: "error", segments: ["space", "openings", 0, "passage"], reason: 'The model has no site "absent".' },
          warning,
        ],
        placements: ["neighbor/facade", "house/ground/hall/floor", "house/ground/hall/ceiling", "house/ground/next/floor", "house/ground/next/ceiling", "house/ground/walls/0/0", "house/ground/walls/1/0", "house/ground/walls/1/1", "house/ground/walls/1/2", "house/ground/walls/2/0", "house/ground/walls/3/0", "house/ground/walls/4/0", "house/ground/walls/5/0", "house/ground/walls/6/0"],
        links: [
          { connectorId: "site/house/ground/doorway", from: "site/house/ground/doorway/from", to: "site/house/ground/doorway/to" },
          { connectorId: "site/house/ground/doorway", from: "site/house/ground/doorway/to", to: "site/house/ground/doorway/from" },
        ],
        draws: ["site/neighbor/facade", "site/house/ground/hall/floor", "site/house/ground/hall/ceiling", "site/house/ground/next/floor", "site/house/ground/next/ceiling", "site/house/ground/walls/0/0", "site/house/ground/walls/1/0", "site/house/ground/walls/1/1", "site/house/ground/walls/1/2", "site/house/ground/walls/2/0", "site/house/ground/walls/3/0", "site/house/ground/walls/4/0", "site/house/ground/walls/5/0", "site/house/ground/walls/6/0"],
      },
      openings: {
        findings: [
          { kind: "placement", severity: "error", segments: ["openings", 0, "hostId"], reason: 'Unknown host matter "missing-slab"' },
          warning,
        ],
        placements: ["block", "neighbor/facade"],
        links: [],
        draws: ["yard/block", "yard/neighbor/facade"],
      },
      couplings: {
        findings: [
          { kind: "placement", severity: "error", segments: ["couplings", 0], reason: 'Joint "absent" of "start" is not there' },
          warning,
        ],
        placements: ["start", "end", "neighbor/facade"],
        links: [],
        draws: ["yard/start", "yard/end", "yard/neighbor/facade"],
      },
      sights: {
        findings: [
          { kind: "placement", severity: "error", segments: ["sights", 0], reason: 'Sight demand "privacy" is broken (share 1.0000, bounds [1.0000, 1.0000], required at-most 0).' },
          warning,
        ],
        placements: ["start", "end", "neighbor/facade"],
        links: [],
        draws: ["yard/start", "yard/end", "yard/neighbor/facade"],
      },
    };
    for (const [name, key] of faults) {
      const entry = entries.find(([entryName]) => entryName === name)![1] as unknown as {
        readonly base: Record<string, unknown>;
        readonly choices: Record<string, unknown>;
        readonly stand: (props: unknown, option?: string, owner?: AutoMovieCompiler) => readonly unknown[];
      };
      const before = entry.stand(entry.base, key) as readonly {
        findings: readonly {
          producer?: string; kind: string; severity?: string; segments: readonly (string | number)[];
          value: unknown; reason: string; causes?: readonly { kind: string; value: unknown }[];
        }[];
        placements: readonly { id: string; path: readonly string[] }[];
        routes: { links: readonly unknown[] | null; findings: readonly { kind: string; reason?: string }[] };
        draws: { placements: readonly string[] | null; findings: readonly { kind: string; reason?: string }[] };
      }[];
      assert.equal(before.length, 1, name + "." + key);
      assert.ok(before[0]!.findings.every(({ severity }) => severity === "warning"),
        name + "." + key + " base has only warnings");
      assert.ok(before[0]!.findings.some(({ producer, kind }) => producer === "environment.finish" && kind === "material"));
      assert.ok(before[0]!.placements.some(({ path }) => path[0] === "neighbor"));
      assert.ok(before[0]!.routes.links !== null && before[0]!.draws.placements !== null);
      assert.deepEqual(before[0]!.routes.findings, []);
      assert.deepEqual(before[0]!.draws.findings, []);
      const edited = entry.stand({ ...entry.base, [key]: entry.choices[key] }, key) as typeof before;
      assert.equal(edited.length, 1, name + "." + key);
      assert.deepEqual(edited[0]!.routes.findings, []);
      assert.deepEqual(edited[0]!.draws.findings, []);
      const errors = edited[0]!.findings.filter(({ severity }) => severity === "error");
      assert.deepEqual(errors.map(({ producer, value, causes }) => [
        producer, value, causes?.map((cause) => [cause.kind, cause.value]) ?? [],
      ]), expectedErrors[key], name + "." + key + " producers, published values and causes");
      assert.deepEqual(edited[0]!.findings.filter(({ severity }) => severity === "warning"),
        before[0]!.findings, name + "." + key + " preserves warnings");
      const detail = expectedDetails[key]!;
      assert.deepEqual(
        edited[0]!.findings.map(({ kind, severity, segments, reason }) => ({ kind, severity, segments, reason })),
        detail.findings, name + "." + key + " complete ordered findings");
      assert.deepEqual(edited[0]!.placements.map(({ path }) => path.join("/")),
        detail.placements, name + "." + key + " surviving placements");
      assert.deepEqual(edited[0]!.routes.links, detail.links, name + "." + key + " surviving links");
      assert.deepEqual(edited[0]!.draws.placements, detail.draws, name + "." + key + " surviving draws");
      assert.deepEqual(entry.stand({ ...entry.base, [key]: entry.choices[key] }, key), edited, name + "." + key + " warm");
      using fresh = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024, brands: types });
      const cold = entry.stand({ ...entry.base, [key]: entry.choices[key] }, key, fresh) as typeof before;
      assert.deepEqual(cold, edited, name + "." + key + " fresh");
      assert.deepEqual(entry.stand(entry.base, key) as typeof before, before, name + "." + key + " restored");
      using clean = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024, brands: types });
      assert.deepEqual(entry.stand(entry.base, key, clean), before, name + "." + key + " fresh base");
    }
  });
});
