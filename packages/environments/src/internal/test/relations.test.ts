import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentTerrain,
  IAutoMoviePartModel,
  IAutoMoviePartScene,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
  IAutoMovieVisualApproximationPolicy,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { afterAll, describe, test } from "vitest";

import { requireFixture } from "../../executable/cases/requireFixture";
import {
  AutoMovieEnvironmentBuilding,
  AutoMovieEnvironmentFeature,
  AutoMovieEnvironmentGround,
  AutoMovieEnvironmentLayout,
  AutoMovieEnvironmentRoom,
  AutoMovieEnvironmentSpace,
  AutoMovieEnvironmentWorkLine,
} from "../../index";
import type { IPlaceReading } from "./place-changes/IPlaceReading";
import type { IPlaceRelation } from "./place-changes/IPlaceRelation";
import { changeCount } from "./place-changes/changeCount";
import { closeThreshold } from "./place-changes/closeThreshold";
import { createDoorFillings } from "./place-changes/createDoorFillings";
import { createWorkCounter } from "./place-changes/createWorkCounter";
import { describeFinding } from "./place-changes/describeFinding";
import { findPlacement } from "./place-changes/findPlacement";
import { leanPlace } from "./place-changes/leanPlace";
import { listBrokenRelations } from "./place-changes/listBrokenRelations";
import { listIdleInputs } from "./place-changes/listIdleInputs";
import { listMirrorMisses } from "./place-changes/listMirrorMisses";
import { listPlaceDifferences } from "./place-changes/listPlaceDifferences";
import { listValueFaults } from "./place-changes/listValueFaults";
import { plainBox } from "./place-changes/plainBox";
import { plainDoor } from "./place-changes/plainDoor";
import { readPlace } from "./place-changes/readPlace";
import { relateClearArea } from "./place-changes/relateClearArea";
import { relateDistance } from "./place-changes/relateDistance";
import { relateFacing } from "./place-changes/relateFacing";
import { relateOrder } from "./place-changes/relateOrder";
import { relatePassage } from "./place-changes/relatePassage";
import { relatePosition } from "./place-changes/relatePosition";
import { relateReach } from "./place-changes/relateReach";
import { relateSize } from "./place-changes/relateSize";
import { relateSupport } from "./place-changes/relateSupport";
import { removeMember } from "./place-changes/removeMember";
import { renameMembers } from "./place-changes/renameMembers";
import { reorderMembers } from "./place-changes/reorderMembers";
import { replaceThing } from "./place-changes/replaceThing";
import { scaleLengths } from "./place-changes/scaleLengths";
import { turnPlace } from "./place-changes/turnPlace";

/** The arguments of a small template, whose names, things and counts the caller gives. */
interface IOffice {
  readonly names: {
    readonly building: string;
    readonly set: string;
    readonly first: string;
    readonly second: string;
    readonly table: string;
    readonly seat: string;
  };

  /** Where the desk stands from the middle of the first room, metres. */
  readonly at: { readonly x: number; readonly z: number };

  /** Clear distance of the chair from the front of the desk, metres. */
  readonly gap: number;

  readonly desk: IAutoMovieEnvironmentModelSource;
  readonly chair: IAutoMovieEnvironmentModelSource;

  /** What stands on the desk, if anything. */
  readonly lamp?: IAutoMovieEnvironmentModelSource;

  /** The stools by key, each at its own place along the wall. */
  readonly stools: readonly { readonly key: string; readonly x: number }[];
  readonly stool: IAutoMovieEnvironmentModelSource;

  /** The doors between the rooms: where each stands along the wall and how far it is open. */
  readonly doors: readonly {
    readonly key: string;
    readonly offset: number;
    readonly open: number;
  }[];
}

const FINISH = { color: "#c1b7a5", metallic: 0, roughness: 0.5 } as const;
const DESK: IAutoMoviePartUse = { part: plainBox([1.4, 0.74, 0.7]) };
const CHAIR: IAutoMoviePartUse = { part: plainBox([0.5, 0.8, 0.5]) };
const LAMP: IAutoMoviePartUse = { part: plainBox([0.2, 0.4, 0.2]) };

/** A stool whose width a seed draws between 0.3 m and 0.5 m. */
const STOOL: IAutoMoviePartUse = {
  part: {
    type: "leaf",
    element: {
      shape: { type: "box", width: { dimension: "width" }, height: 0.45, depth: 0.4 },
      color: "#8a7a68",
      roughness: 0.5,
      weight: { type: "measured", kg: 3 },
    },
    ports: {},
  },
  draw: {
    family: "stool",
    units: { width: "m" },
    bands: {
      width: {
        minimum: 0.3,
        maximum: 0.5,
        unit: "m",
        source: { type: "estimate", reason: "test fixture" },
      },
    },
  },
};

const PROPS: IOffice = {
  names: {
    building: "house",
    set: "suite",
    first: "hall",
    second: "study",
    table: "desk",
    seat: "chair",
  },
  at: { x: -2, z: -1 },
  gap: 0.5,
  desk: DESK,
  chair: CHAIR,
  lamp: LAMP,
  stools: [
    { key: "oak", x: -4 },
    { key: "elm", x: -2.5 },
    { key: "ash", x: -1 },
  ],
  stool: STOOL,
  doors: [
    { key: "east", offset: -2, open: 90 },
    { key: "west", offset: 2, open: 90 },
  ],
};

/** A seed that belongs to a key and not to its place in the list. */
const seedOf = (key: string): number =>
  [...key].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 65521, 7);

/** The pieces of the office. The stools come first, so that a fault of a later piece is its own. */
function piecesOf(props: IOffice): IAutoMovieEnvironmentPiece[] {
  const { names, at, gap, desk, chair, lamp, stools, stool } = props;
  return [
    { id: names.table, model: desk, relation: { type: "at", at } },
    ...stools.map(
      ({ key, x }): IAutoMovieEnvironmentPiece => ({
        id: key,
        model: "draw" in stool ? { ...stool, seed: seedOf(key) } : stool,
        relation: { type: "at", at: { x, z: 2.5 } },
      }),
    ),
    {
      id: names.seat,
      model: chair,
      relation: { type: "beside", piece: names.table, side: "front", gap, faces: "toward" },
    },
    ...(lamp
      ? [
          {
            id: "lamp",
            model: lamp,
            relation: { type: "on", piece: names.table, site: "top" },
          } as const,
        ]
      : []),
  ];
}

/** Two rooms of 10 m and 4 m by 8 m that share a wall, furnished on their first floor. */
function office(
  props: IOffice,
  pieces: readonly IAutoMovieEnvironmentPiece[] = piecesOf(props),
): IAutoMovieEnvironmentDeclaration {
  const { names, doors } = props;
  const room = (id: string, x: number, width: number) =>
    ({ id, outline: { type: "rectangle", x, z: 0, width, depth: 8 } }) as const;
  return AutoMovieEnvironmentLayout.create({
    id: "town",
    entries: [
      {
        type: "place",
        id: names.building,
        content: AutoMovieEnvironmentBuilding.building({
          wallThickness: 0.2,
          slabThickness: 0.2,
          finish: FINISH,
          levels: [
            {
              id: "ground",
              height: 3,
              rooms: [room(names.first, 0, 10), room(names.second, 10, 4)],
              openings: doors.map(({ key, offset, open }) => ({
                id: key,
                kind: "door",
                wall: { from: names.first, to: names.second },
                along: { align: "center", offset },
                fill: {
                  type: "model",
                  model: { part: plainDoor() },
                  aperture: "way",
                  joints: ["swing"],
                  values: { swing: open },
                },
              })),
            },
          ],
        }),
      },
      {
        type: "place",
        id: names.set,
        content: {
          type: "furnishing",
          room: { type: "room", room: [names.building, "ground", names.first] },
          pieces,
        },
      },
    ],
  });
}

/** The relations that hold however the office stands, by the names of its request. */
function rigidRelations({ names, doors, stools }: IOffice): IPlaceRelation[] {
  const [desk, chair] = [
    [names.set, names.table],
    [names.set, names.seat],
  ];
  return [
    relateDistance(chair, desk),
    relateFacing(chair, desk),
    relatePosition(chair, desk),
    relateOrder(stools.map(({ key }) => [names.set, key])),
    ...stools.map(({ key }) => relateSize([names.set, key])),
    ...doors.map(({ key }) =>
      relatePosition(
        [names.building, "ground", key, "tip"],
        [names.building, "ground", key],
      ),
    ),
  ];
}

/** Those that need a level floor as well: what rests, and where one gets. */
function levelRelations(props: IOffice): IPlaceRelation[] {
  const { names, doors, lamp } = props;
  const room = (id: string): string[] => [names.building, "ground", id];
  return [
    relateSupport([names.set, names.table], [names.building]),
    relateSupport([names.set, names.seat], [names.building]),
    ...(lamp ? [relateSupport([names.set, "lamp"], [names.set, names.table])] : []),
    ...doors.map(({ key }) => relatePassage(room(key))),
    relateReach(room(names.first), room(names.second)),
    relateClearArea(room(names.first)),
    relateClearArea(room(names.second)),
  ];
}

const relationsOf = (props: IOffice): IPlaceRelation[] => [
  ...rigidRelations(props),
  ...levelRelations(props),
];

const { compiler } = createWorkCounter();
afterAll(() => compiler.close());

const read = (declaration: IAutoMovieEnvironmentDeclaration): IPlaceReading =>
  readPlace(compiler, declaration);

/** A place that must be sound. */
function stand(declaration: IAutoMovieEnvironmentDeclaration): IPlaceReading {
  const place: IPlaceReading = read(declaration);
  assert.deepEqual(place.errors.map(describeFinding), []);
  assert.deepEqual(place.warnings.map(describeFinding), []);
  return place;
}

/** What a relation measures, to a nanometre. */
function measure(place: IPlaceReading, relation: IPlaceRelation): number[] {
  const values = relation.read(place);
  assert.ok(values, relation.name);
  return values.map(({ value }) => value);
}

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  for (const [i, value] of expected.entries())
    assert.ok(nclose(actual[i]!, value, 1e-9), `${actual.join()} is not ${expected.join()}`);
}

/** Pieces of the office with one of them exchanged. */
const withPiece = (
  props: IOffice,
  id: string,
  change: Partial<IAutoMovieEnvironmentPiece>,
): IAutoMovieEnvironmentPiece[] =>
  piecesOf(props).map((piece) => (piece.id === id ? { ...piece, ...change } : piece));

/** The office as it is asked for, which the first case checks to be sound. */
const plain: IPlaceReading = read(office(PROPS));

describe("relations of a changed place", (): void => {
  test("keeps literal and nested placement paths distinct when one copy changes", () => {
    using owner = new AutoMovieCompiler();
    const readPair = (width: number, other = 1) => {
      const seat = (name: string, x: number, size: number) => ({
        name, use: { part: plainBox([size, 1, 1]) },
        frame: { xyz: [x, 0.5, 0], xyzw: [0, 0, 0, 1] },
      } as const);
      const pair = readPlace(owner, {
        type: "environment", id: "hall", entries: [],
        space: AutoMovieEnvironmentSpace.compose({
          id: "floor", places: [
            seat("row/seat", 1, width), seat("row%2Fseat", -3, 3),
            seat("seat", 12, 1), seat("anchor seat", 16, other),
          ],
          children: [{
            name: "row", frame: { xyz: [8, 0, 0], xyzw: [0, 0, 0, 1] },
            space: AutoMovieEnvironmentSpace.compose({ id: "line", places: [seat("seat", 0, 2)] }),
          }],
        }),
      });
      assert.deepEqual(pair.errors, []);
      return pair;
    };
    const before = readPair(1);
    const changed = readPair(1.5);
    const literal = ["row/seat"];
    const nested = ["row", "seat"];
    assert.deepEqual({
      widths: [literal, nested, ["row%2Fseat"]].map((path) => measure(changed, relateSize(path))[0]),
      between: measure(changed, relatePosition(nested, literal)),
      resized: listPlaceDifferences(before, changed),
    }, { widths: [1.5, 2, 3], between: [7, 0, 0], resized: ["row%2Fseat: size x 1 became 1.5"] });
    assert.deepEqual(listPlaceDifferences(before, readPair(1)), []);
    assert.deepEqual(listPlaceDifferences(before, readPair(1, 2)), ["anchor seat: size x 1 became 2"]);
    assert.deepEqual(renameMembers([literal, nested, ["row.seat"]], { row: "aisle" }),
      [literal, ["aisle", "seat"], ["row.seat"]]);
    assert.deepEqual(renameMembers([literal, nested], { "row/seat": "bench" }), [["bench"], nested]);
  });

  test("follows only the permitted direction when the crossing changes", () => {
    using owner = new AutoMovieCompiler();
    const bank: IAutoMovieEnvironmentTerrain = {
      type: "terrain", width: 4, depth: 4, relief: { type: "plane" }, finish: FINISH, tolerance: 0.05,
    };
    const read = (session: AutoMovieCompiler, direction: "from-to" | "to-from" | "both") => {
      const place = readPlace(session, {
        type: "environment", id: "river", entries: [
          { type: "place", id: "near", content: bank },
          { type: "place", id: "far", content: bank, place: { offset: { x: 0, y: 0, z: 8 } } },
          {
            type: "connect", id: "crossing", content: AutoMovieEnvironmentFeature.passage({
              from: ["near"], to: ["far"], direction, width: 1, color: FINISH.color,
              form: { type: "bridge", thickness: 0.2 },
            }),
          },
        ],
      });
      assert.deepEqual(place.errors, []);
      assert.ok(place.environment);
      return [
        requireFixture(session.environment.routeGraph(place.environment)).links.length,
        ...measure(place, relateReach(["near"], ["far"])),
        ...measure(place, relateReach(["far"], ["near"])),
      ];
    };
    for (const [direction, expected] of [
      ["from-to", [1, 1, 0]], ["to-from", [1, 0, 1]], ["both", [2, 1, 1]], ["from-to", [1, 1, 0]],
    ] as const) {
      using fresh = new AutoMovieCompiler();
      assert.deepEqual(read(fresh, direction), expected);
      assert.deepEqual(read(owner, direction), expected);
    }
  });

  test("reads a repeated doorway and its floor across shots without changing the other copy", () => {
    const counted = createWorkCounter();
    using owner = counted.compiler;
    const plan = (open: boolean, material: string) => {
      const entry = office(PROPS).entries[0]!;
      assert.ok(entry.type === "place" && entry.content.type === "building");
      const layout: IAutoMovieEnvironmentDeclaration = {
        type: "environment", id: "floor", entries: [{
          ...entry, content: AutoMovieEnvironmentBuilding.building({
            ...entry.content, floor: { ...FINISH, material },
          }),
        }],
      };
      return AutoMovieEnvironmentSpace.compose({
        id: "suite", places: [], layout: open ? layout : closeThreshold(layout, "east"),
      });
    };
    const shared = plan(true, "wood");
    const request = (open: boolean, floor: string): IAutoMovieEnvironmentDeclaration => ({
      type: "environment", id: "hotel", entries: [],
      space: AutoMovieEnvironmentSpace.compose({
        id: "building", places: [], children: [{
          name: "wing", space: shared,
          repeat: {
            keys: ["near", "far"],
            relation: { type: "chain", step: { xyz: [20, 0, 0], xyzw: [0, 0, 0, 1] } },
            byKey: { near: { space: plan(open, floor) } },
          },
        }],
      }),
    });
    const inspect = (place: IPlaceReading) => {
      const { compiler: { environment: api }, environment } = place;
      assert.deepEqual(place.errors, []);
      assert.ok(environment);
      const display = requireFixture(api.display(environment));
      const world = requireFixture(api.collisionWorld(environment));
      const shapes = [...world.anchored, ...world.movable];
      const routes = requireFixture(api.routeGraph(environment));
      const readWing = (key: string, x: number) => {
        const home = ["wing", key, "house", "ground"] as const;
        const room = environment.spaces.find(({ path }) => isDeepStrictEqual(path, [...home, "hall"]));
        assert.ok(room, JSON.stringify(environment.spaces.map(({ path }) => path)));
        const query = { environment, spaceId: room.id };
        const ground = requireFixture(api.ground({ ...query, x, z: 2 }));
        assert.ok(ground);
        const faces = requireFixture(api.roomFaces(query));
        const views = requireFixture(api.roomViews({
          ...query, spacing: 1, reach: { minimum: 0.3, maximum: 8 }, incidence: 75 * Math.PI / 180,
          field: 35 * Math.PI / 180, clearance: 0.25, candidates: 12,
        }));
        const door = (name: string) => {
          const path = [...home, name] as const;
          const slot = requireFixture(api.fixture({ environment, path }));
          assert.ok(slot);
          const parts = display.filter(({ placement }) => placement === slot.id);
          const solids = shapes.filter(({ entryId }) => entryId === slot.id);
          const openings = faces.flatMap((face) => face.openings).filter(({ placement }) => placement === slot.id);
          const links = routes.links.filter(({ connectorId, sections }) => connectorId === slot.id &&
            sections.length > 0 && sections.every(({ surfaceId }) => surfaceId !== null));
          assert.deepEqual([parts.length, solids.length, openings.length], [1, 3, 1], slot.id);
          return {
            links: links.map(({ from, to }) => [from, to]),
            area: openings[0]!.fill.reduce((sum, item) => sum + item.area, 0),
            solids: solids.map(({ bounds }) => bounds),
            drawn: parts[0]!.model.parts.map(({ transform }) => transform),
            tip: requireFixture(api.anchor({ environment, path: [...path, "tip"] })).frame,
          };
        };
        return { ground, views, east: door("east"), west: door("west") };
      };
      return { near: readWing("near", 2), far: readWing("far", 22), warnings: place.warnings };
    };
    const readShot = (session: AutoMovieCompiler, open: boolean, floor: string) =>
      inspect(readPlace(session, request(open, floor)));
    const original = readPlace(owner, request(true, "wood"));
    const before = inspect(original);
    assert.ok(before.near.views.views.length > 0);
    assert.equal(before.near.east.links.length, 2);
    assert.equal(before.near.west.links.length, 2);
    assert.equal(before.near.ground.acoustic, "wood");
    counted.take("");
    assert.deepEqual(readShot(owner, true, "wood"), before);
    assert.deepEqual(counted.take(""), {});
    for (const [open, floor] of [[false, "wood"], [false, "steel"], [true, "wood"]] as const) {
      using fresh = new AutoMovieCompiler();
      const after = readShot(owner, open, floor);
      assert.deepEqual(after, readShot(fresh, open, floor));
      assert.deepEqual(after.far, before.far);
      assert.deepEqual(after.near.west, before.near.west);
      assert.equal(after.near.ground.material, floor);
      assert.equal(after.near.ground.acoustic, floor === "wood" ? "wood" : "metal");
      if (open) assert.deepEqual(after, before);
      else {
        assert.equal(after.near.east.links.length, 0);
        assert.ok(after.near.east.area > before.near.east.area);
        assert.notDeepEqual(after.near.east.solids, before.near.east.solids);
        assert.notDeepEqual(after.near.east.drawn, before.near.east.drawn);
        assert.notDeepEqual(after.near.east.tip, before.near.east.tip);
      }
      assert.deepEqual(inspect(original), before);
    }
  });

  test("furnishes distinct literal room paths under a turn and entry reorder", () => {
    using kept = new AutoMovieCompiler();
    const read = (owner: AutoMovieCompiler, degrees: 0 | 90 | 180, reversed: boolean, missing: boolean) => {
      const building = (id: string, level: string, x: number) => ({
        type: "place" as const, id, place: { offset: { x, y: 0, z: 0 } },
        content: AutoMovieEnvironmentBuilding.building({
          wallThickness: 0.2, slabThickness: 0.1, finish: FINISH,
          levels: [{ id: level, height: 3, rooms: [{
            id: "R", outline: { type: "rectangle", x: -3, z: -2, width: 6, depth: 4 },
          }] }],
        }),
      });
      const desk = (id: string, name: string, level: string) => ({
        type: "place" as const, id, content: AutoMovieEnvironmentRoom.furnishedRoom({
          room: { type: "room", room: [name, level, "R"] },
          pieces: [{ id: "desk", model: plainBox([1, 1, 0.6]), relation: { type: "at", at: { x: 1, z: 0 } } }],
        }),
      });
      const entries = [
        building("wing/a", "L", 0), building("wing", "a/L", 20),
        desk("left", "wing/a", missing ? "absent" : "L"), desk("right", "wing", "a/L"),
      ];
      const rotation = degrees === 90
        ? { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }
        : { x: 0, y: degrees === 180 ? 1 : 0, z: 0, w: degrees === 180 ? 0 : 1 };
      const result = owner.environment.compile({
        type: "environment", id: "yard", entries: reversed ? entries.reverse() : entries,
        frame: { position: { x: 3, y: 0, z: 1 }, rotation },
      });
      assert.ok(result.value);
      const errors = result.success ? [] : result.errors;
      assert.deepEqual(errors.map(({ kind, segments, reason }) => [kind, segments, reason]), missing
        ? [["placement", ["entries", "left", "content", "room"], 'Unknown anchor ["wing/a","absent","R"]']]
        : [], JSON.stringify(errors));
      assert.deepEqual(result.warnings ?? [], []);
      const desks = result.value.placements.filter(({ path }) => path.at(-1) === "desk");
      const names = missing ? ["right"] : reversed ? ["right", "left"] : ["left", "right"];
      assert.deepEqual(desks.map(({ path }) => path), names.map((id) => [id, "desk"]));
      const world = requireFixture(owner.environment.collisionWorld(result.value));
      const solids = world.movable.filter(({ entryId }) => entryId.endsWith("/desk"));
      const display = requireFixture(owner.environment.display(result.value));
      const draws = display.filter(({ placement }) => placement.endsWith("/desk"));
      const expected = names.map((name) => "yard/" + name + "/desk").sort();
      assert.deepEqual(solids.map(({ entryId }) => entryId).sort(), expected);
      assert.deepEqual(draws.map(({ placement }) => placement).sort(), expected);
      for (const { id, path, frame, bounds } of desks) {
        const offset = path[0] === "left" ? 1 : 21;
        const x = degrees === 90 ? 3 : 3 + (degrees === 0 ? offset : -offset);
        const z = degrees === 90 ? 1 - offset : 1;
        const [dx, dz] = degrees === 90 ? [0.3, 0.5] : [0.5, 0.3];
        near([frame.position.x, frame.position.z], [x, z]);
        const solid = solids.find(({ entryId }) => entryId === id);
        assert.ok(bounds && solid);
        for (const { min, max } of [bounds, solid.bounds])
          near([min.x, max.x, min.z, max.z], [x - dx, x + dx, z - dz, z + dz]);
      }
      return { desks, solids, draws, errors, warnings: result.warnings ?? [] };
    };
    const original = read(kept, 0, false, false);
    let previous = original;
    for (const [degrees, reversed, missing] of [
      [0, true, false], [90, true, false], [90, true, true], [90, true, false],
      [180, true, false], [180, true, true], [180, true, false], [0, true, false], [0, false, false],
    ] as const) {
      using fresh = new AutoMovieCompiler();
      const changed = read(kept, degrees, reversed, missing);
      assert.deepEqual(changed, read(fresh, degrees, reversed, missing));
      if (missing) {
        assert.deepEqual(changed.desks, previous.desks.filter(({ path }) => path[0] === "right"));
        assert.deepEqual(changed.solids, previous.solids.filter(({ entryId }) => entryId === "yard/right/desk"));
        assert.deepEqual(changed.draws, previous.draws.filter(({ placement }) => placement === "yard/right/desk"));
      }
      if (!reversed) assert.deepEqual(changed, original);
      previous = changed;
    }
  });

  test("replaces one supplied item inside a keyed relation", () => {
    using kept = new AutoMovieCompiler();
    const read = (owner: AutoMovieCompiler, keys: string[], width: number, roomWidth = 3) => {
      const result = owner.environment.compile({
        type: "environment", id: "hall",
        entries: [{ type: "place", id: "room", content: AutoMovieEnvironmentRoom.furnishedRoom({
          room: { type: "size", width: roomWidth, depth: 4 },
          rows: [{
            id: "bank", keys, lead: "cabinet", wall: "-z", gap: 0.1, along: { align: "start" },
            pieces: [{ id: "cabinet", model: plainBox([0.4, 1.2, 0.4]), relation: { type: "at", at: { x: 0, z: 0 } } }],
            byKey: width === 0.4 ? undefined : { B: { cabinet: { part: plainBox([width, 1.2, 0.4]) } } },
          }],
        }) }],
      });
      assert.ok(result.value);
      const members = result.value.placements.map(({ path, bounds }) => ({
        path, left: bounds!.min.x, right: bounds!.max.x,
      }));
      assert.deepEqual(members.map(({ path }) => path), keys.map((key) => ["room", "bank-" + key]));
      const errors = result.success ? [] : result.errors;
      if (roomWidth < 1.8) assert.ok(errors.some(({ reason }) => /wall|fit|outside/i.test(reason)), JSON.stringify(errors));
      else assert.deepEqual(errors, []);
      for (const [i, member] of members.entries()) {
        assert.ok(nclose(member.right - member.left, keys[i] === "B" ? width : 0.4, 1e-9), JSON.stringify(members));
        if (i) assert.ok(nclose(member.left - members[i - 1]!.right, 0.1, 1e-9));
      }
      return { members, errors, warnings: result.warnings ?? [] };
    };
    const first = read(kept, ["A", "B", "C"], 0.4);
    assert.ok(nclose(first.members[2]!.right - first.members[0]!.left, 1.4, 1e-9));
    for (const [order, width, span] of [
      ["ABC", 0.8, 3], ["BCA", 0.8, 3], ["AC", 0.4, 3], ["ABC", 0.8, 1.6], ["ABC", 0.4, 3],
    ] as const) {
      using fresh = new AutoMovieCompiler();
      const edit = read(kept, [...order], width, span);
      assert.deepEqual(edit, read(fresh, [...order], width, span));
      if (order === "ABC" && span === 3) {
        assert.deepEqual(edit.members[0], first.members[0]);
        if (width === 0.4) assert.deepEqual(edit, first);
        else {
          assert.ok(nclose(edit.members[2]!.right - edit.members[0]!.left, 1.8, 1e-9));
          assert.ok(nclose(edit.members[2]!.left - first.members[2]!.left, 0.4, 1e-9));
        }
      }
    }
  });

  test("attributes a missing keyed model to its literal selection and retains the other cabinets", () => {
    using kept = new AutoMovieCompiler();
    const read = (owner: AutoMovieCompiler, keys: string[], missing: boolean) => {
      const absent = { part: { type: "reference", target: "part-model", id: "absent" } } as const;
      const result = owner.environment.compile({
        type: "environment", id: "hall", entries: [{
          type: "place", id: "room", content: AutoMovieEnvironmentRoom.furnishedRoom({
            room: { type: "size", width: 6, depth: 4 },
            rows: [{
              id: "bank", keys, lead: "cabinet", wall: "-z", gap: 0.1,
              pieces: [{ id: "cabinet", model: plainBox([0.4, 1.2, 0.4]), relation: { type: "at", at: { x: 0, z: 0 } } }],
              byKey: { "B/C": { cabinet: missing ? absent : { part: plainBox([0.8, 1.2, 0.4]) } } },
            }],
          }),
        }],
      });
      assert.ok(result.value);
      const errors = result.success ? [] : result.errors;
      assert.deepEqual(errors.map(({ kind, segments, value, reason }) => [kind, segments, value, reason]),
        missing && keys.includes("B/C") ? [[
          "reference", ["entries", "room", "content", "rows", "bank", "byKey", "B/C", "cabinet"],
          "absent", "Missing placed model.",
        ]] : [], JSON.stringify(errors));
      assert.deepEqual(result.warnings ?? [], []);
      const cabinets = result.value.placements.map(({ path, frame }) => ({ path, frame }));
      assert.deepEqual(cabinets.map(({ path }) => path), keys
        .filter((key) => !missing || key !== "B/C").map((key) => ["room", "bank-" + key]));
      return { cabinets, errors, warnings: result.warnings ?? [] };
    };
    const keys = ["__proto__", "B/C", "constructor"];
    const original = read(kept, keys, false);
    for (const [selected, missing] of [
      [keys, true], [[keys[0]!, keys[2]!], true], [keys, true], [keys, false],
    ] as const) {
      using fresh = new AutoMovieCompiler();
      const edit = read(kept, [...selected], missing);
      assert.deepEqual(edit, read(fresh, [...selected], missing));
      if (!missing) assert.deepEqual(edit, original);
    }
  });

  test("places supplied loads and landmarks by their base ports", () => {
    using session = new AutoMovieCompiler();
    const origin = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
    const pad = plainBox([1, 0.2, 1]);
    const dock: IAutoMoviePartSpace = {
      type: "space", id: "dock",
      places: [{
        name: "pad", frame: { ...origin, xyz: [0, -0.1, 0] },
        use: { part: {
          ...pad,
          ports: { ...pad.ports, top: { frame: { ...origin, xyz: [0, 0.1, 0] }, accepts: "support" } },
        } },
      }],
      ports: { wait: { anchor: ["pad", "top"], accepts: "support" } },
    };
    const station = (name: string, x: number) => ({
      cell: { name, space: dock, frame: { xyz: [x, 1, 0], xyzw: [0, 1, 0, 0] } }, wait: "wait",
    }) as const;
    const readBoth = (owner: AutoMovieCompiler, height: number, contact?: string) => {
      const base = { ...origin, xyz: [0.1, -height / 2, 0] } as const;
      const block = plainBox([0.4, height, 0.4]);
      const part = {
        ...block,
        ports: { socket: { frame: base, accepts: "base" } },
        sites: { ...block.sites, sole: { frame: base, surface: { type: "point" } } },
      } as const;
      const ground = AutoMovieEnvironmentGround.compose({
        id: "yard", paths: [],
        terrain: { width: 8, depth: 8, tolerance: 0.01, finish: FINISH, relief: { type: "plane" } },
        landmarks: [{
          point: { id: "marker", at: { x: 2, z: 3 } }, content: { type: "object", model: { part } },
          by: contact === undefined ? undefined : [contact === "base" ? "sole" : contact],
        }],
      });
      const line = AutoMovieEnvironmentWorkLine.compose({
        id: "line", stations: [station("start", 0), station("middle", 3), station("end", 6)],
        load: {
          name: "load", by: contact === undefined ? undefined : ["crate", contact === "base" ? "socket" : contact],
          space: { type: "space", id: "cargo", places: [{ name: "crate", frame: origin, use: { part } }] },
        },
      });
      const result = owner.environment.compile({
        type: "environment", id: "works", entries: [],
        space: { ...line, layout: ground.layout },
      });
      assert.ok(result.value, JSON.stringify(!result.success && result.errors));
      const display = owner.environment.display(result.value);
      assert.ok(display.success && display.value.length >= 4);
      const graph = owner.environment.routeGraph(result.value);
      assert.ok(graph.success, JSON.stringify(!graph.success && graph.errors));
      const route = graph.value.links.map(({ connectorId, from, to, length }) => ({ connectorId, from, to, length }));
      const world = owner.environment.collisionWorld(result.value);
      assert.ok(world.success, JSON.stringify(!world.success && world.errors));
      const shapes = [...world.value.anchored, ...world.value.movable];
      const bodies = shapes.map(({ entryId }) => entryId).sort();
      if (contact === "base") {
        const supports = owner.environment.supportReport(result.value);
        assert.ok(supports.success);
        for (const [path, host, y] of [["load/crate", "start/pad", 1], ["marker", "ground", 0]] as const) {
          const id = result.value.placements.find((p) => p.path.join("/") === path)!.id;
          const support = supports.value.find(({ node }) => node === id);
          assert.ok(support && support.status === "resting", JSON.stringify(support));
          assert.ok(support.support?.includes("/" + host), JSON.stringify(support));
          assert.ok(display.value.some((row) => row.placement === id && row.model.parts.length > 0));
          const shape = shapes.find(({ entryId }) => entryId === id);
          assert.ok(shape);
          assert.ok(nclose(shape.bounds.min.y, y, 1e-9));
          assert.ok(nclose(shape.bounds.max.y, y + height, 1e-9));
        }
      }
      const at = (id: string) => result.value?.placements.find(({ path }) => path[0] === id)?.frame.position;
      return {
        load: at("load"), marker: at("marker"), end: at("end"), route, bodies,
        errors: result.success ? [] : result.errors.map(({ segments, reason }) => ({ segments, reason })),
        warnings: result.warnings ?? [],
      };
    };
    const first = readBoth(session, 0.4, "base");
    assert.deepEqual(first.errors, []);
    assert.ok(nclose(first.load!.x, 0.1, 0.0005) && nclose(first.marker!.x, 1.9, 0.0005));
    assert.ok(nclose(first.load!.y, 1.2, 0.0005) && nclose(first.marker!.y, 0.2, 0.0005));
    assert.deepEqual(first.route.map(({ connectorId, length }) => [connectorId, length]), [["middle", 3], ["end", 3]]);
    assert.equal(first.route[0]!.to, first.route[1]!.from);
    assert.ok(first.bodies.some((id) => id.endsWith("/load/crate")));
    assert.ok(first.bodies.some((id) => id.endsWith("/marker")));
    const taller = readBoth(session, 0.8, "base");
    assert.deepEqual(taller.errors, []);
    assert.deepEqual(taller.route, first.route);
    assert.deepEqual(taller.bodies, first.bodies);
    assert.ok(nclose(taller.load!.y, 1.4, 0.0005) && nclose(taller.marker!.y, 0.4, 0.0005));
    using changed = new AutoMovieCompiler();
    assert.deepEqual(readBoth(changed, 0.8, "base"), taller);
    const centered = readBoth(session, 0.8);
    assert.equal(centered.load!.y, 1);
    assert.equal(centered.marker!.y, 0);
    const missing = readBoth(session, 0.8, "absent");
    assert.ok(missing.errors.some(({ segments }) => segments.includes("by")));
    assert.deepEqual(missing.end, { x: 6, y: 0.9, z: 0 });
    assert.deepEqual(missing.route, first.route);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(readBoth(fresh, 0.8, "absent"), missing);
    assert.deepEqual(readBoth(session, 0.4, "base"), first);
  });

  test("measures what the numbers of the request state", (): void => {
    assert.deepEqual(listPlaceDifferences(plain, stand(office(PROPS))), []);
    const room = (id: string): string[] => ["house", "ground", id];
    near(measure(plain, relateDistance(["suite", "chair"], ["suite", "desk"])), [0.5]);
    // The chair looks back at the desk.
    near(measure(plain, relateFacing(["suite", "chair"], ["suite", "desk"])), [0, 0, -1]);
    near(measure(plain, relateOrder([["suite", "ash"], ["suite", "oak"], ["suite", "elm"]])), [1, 2, 0]);
    near(measure(plain, relateSupport(["suite", "lamp"], ["suite", "desk"])), [1, 1]);
    near(measure(plain, relateSupport(["suite", "chair"], ["suite", "desk"])), [1, 0]);
    near(measure(plain, relateReach(room("study"), room("hall"))), [1]);

    // The open leaf leaves 0.88 m of the way, 0.01 m beside its middle, of which the link
    // takes as much to either side.
    near(measure(plain, relatePassage(room("east"))), [1, 0.86, 2]);
    // The leaf ends 0.9 m before the wall, on the side of the hall.
    near(measure(plain, relatePosition(room("east").concat("tip"), room("east"))), [-0.45, 1, -0.9]);

    // Half a wall of 0.2 m goes off on every side of a room.
    const shut: IPlaceReading = stand(
      closeThreshold(closeThreshold(office(PROPS), "east"), "west"),
    );
    near(measure(shut, relateClearArea(room("hall"))), [9.8 * 7.8]);
    near(measure(shut, relateClearArea(room("study"))), [3.8 * 7.8]);
    near(measure(shut, relateReach(room("study"), room("hall"))), [0]);
  });

  test("keeps the relations when the place is renamed, scaled, turned, moved and leant", (): void => {
    const relations: IPlaceRelation[] = relationsOf(PROPS);
    const broken = (
      after: IAutoMovieEnvironmentDeclaration,
      options?: Parameters<typeof listBrokenRelations>[3],
    ): string[] => listBrokenRelations(plain, stand(after), relations, options);

    // Two names change places, so a branch on either would show.
    const names = { house: "villa", desk: "chair", chair: "desk", hall: "salon", east: "north" };
    const renamed: IOffice = {
      ...PROPS,
      names: renameMembers(PROPS.names, names),
      doors: renameMembers(PROPS.doors, names),
    };
    assert.deepEqual(
      renameMembers(office(PROPS), names),
      office(renamed),
    );
    assert.deepEqual(broken(office(renamed), { kept: relationsOf(renamed) }), []);

    // The width of a stool comes from a band, which no caller scales.
    const sized: IOffice = { ...PROPS, stool: { part: plainBox([0.4, 0.45, 0.4]) } };
    assert.deepEqual(
      listBrokenRelations(
        stand(office(sized)),
        stand(scaleLengths(office(sized), 1.5)),
        relations,
        { scale: 1.5 },
      ),
      [],
    );

    // A turn of 36.9 degrees.
    assert.deepEqual(broken(turnPlace(office(PROPS), 1 / 3, { x: 12, y: 1, z: -5 })), []);
    assert.deepEqual(broken(office({ ...PROPS, at: { x: 1, z: -0.5 } })), []);

    const leant = leanPlace(office(PROPS));
    assert.ok(leant);
    assert.deepEqual(listBrokenRelations(plain, read(leant), rigidRelations(PROPS)), []);
    const land: IAutoMovieEnvironmentTerrain = {
      type: "terrain",
      width: 4,
      depth: 4,
      relief: { type: "plane" },
      finish: FINISH,
      tolerance: 0.05,
    };
    const yard: IAutoMovieEnvironmentDeclaration = {
      type: "environment",
      id: "yard",
      entries: [{ type: "place", id: "land", content: land }],
    };
    assert.equal(leanPlace(yard), null);
    assert.equal(
      leanPlace({
        type: "environment",
        id: "town",
        entries: [],
        space: {
          type: "space",
          id: "all",
          places: [],
          children: [
            {
              name: "back",
              frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
              space: { type: "space", id: "yard", places: [], layout: yard },
            },
          ],
        },
      }),
      null,
    );
  });

  test("closes one of two doors and keeps the other", (): void => {
    const one: IPlaceReading = stand(closeThreshold(office(PROPS), "east"));
    assert.equal(relatePassage(["house", "ground", "absent"]).read(one), null);
    assert.deepEqual(listBrokenRelations(plain, one, levelRelations(PROPS).slice(3, 6)), [
      "passage of house/ground/east: 1, 0.86, 2 became 0, 0, 0",
    ]);
    const none: IPlaceReading = stand(closeThreshold(closeThreshold(office(PROPS), "east"), "west"));
    assert.deepEqual(
      listBrokenRelations(one, none, [
        relateReach(["house", "ground", "hall"], ["house", "ground", "study"]),
      ]),
      ["reach of house/ground/study from house/ground/hall: 1 became 0"],
    );
  });

  test("keeps a door that opens inward on its side when the room turns", (): void => {
    const tip: IPlaceRelation = relatePosition(
      ["house", "ground", "west", "tip"],
      ["house", "ground", "west"],
    );
    // Turns of 90 and 198.9 degrees.
    for (const halfTangent of [1, -6])
      assert.deepEqual(
        listBrokenRelations(plain, stand(turnPlace(office(PROPS), halfTangent)), [tip]),
        [],
      );
  });

  test("keeps the keys after a reorder, a removal, a replacement and its undo", (): void => {
    const declaration: IAutoMovieEnvironmentDeclaration = office(PROPS);
    const reordered: IPlaceReading = stand(reorderMembers(declaration));
    assert.deepEqual(
      listPlaceDifferences(plain, reordered, { reordered: true }).filter(
        (line) => !line.startsWith("house/ground/walls") && !line.startsWith("anchor house/ground/walls"),
      ),
      [],
    );
    assert.ok(listPlaceDifferences(plain, reordered)[0]!.startsWith("order: "));

    assert.deepEqual(listPlaceDifferences(plain, stand(removeMember(declaration, "elm"))), [
      "suite/elm: is gone",
      "anchor suite/elm: is gone",
    ]);

    // A wider desk that is as deep keeps the place of everything beside and upon it.
    const wide: IAutoMovieEnvironmentDeclaration = replaceThing(declaration, "desk", {
      part: plainBox([1.8, 0.74, 0.7]),
    });
    assert.deepEqual(listPlaceDifferences(plain, stand(wide)), ["suite/desk: size x 1.4 became 1.8"]);
    assert.deepEqual(listPlaceDifferences(plain, stand(replaceThing(wide, "desk", DESK))), []);
  });

  test("stands without an optional thing and with none, one and many of a key", (): void => {
    const { lamp: _, ...bare } = PROPS;
    assert.deepEqual(listPlaceDifferences(plain, stand(office(bare))), [
      "suite/lamp: is gone",
      ...["", "/foot", "/top"].map((site) => `anchor suite/lamp${site}: is gone`),
    ]);
    for (const count of [0, 1, 5]) {
      const stools = Array.from({ length: count }, (_, i) => ({ key: `s${i}`, x: 1.5 * i - 4 }));
      const place: IPlaceReading = stand(office({ ...PROPS, stools }));
      assert.deepEqual(
        place.environment!.placements.map(({ path }) => path.join("/")).filter((id) => /\/s\d$/u.test(id)),
        stools.map(({ key }) => `suite/${key}`),
      );
      assert.deepEqual(
        listBrokenRelations(plain, place, [relateDistance(["suite", "chair"], ["suite", "desk"])]),
        [],
      );
    }
  });

  test("takes two unlike things inline, with values and by reference", (): void => {
    // The other desk is deeper and lower, and names its area otherwise.
    const slot = { names: { sites: { top: "plate" } } } as const;
    const part = plainBox([1.2, 0.6, 0.9], { top: "plate", foot: "feet", mount: "base" });
    const span = { dimension: "span" } as const;
    const wide: IAutoMoviePartUse = {
      part: {
        ...part,
        element: {
          ...part.element,
          shape: { type: "box", width: span, height: 0.6, depth: 0.9 },
        },
        sites: {
          plate: {
            frame: { xyz: [0, 0.3, 0], xyzw: [0, 0, 0, 1] },
            surface: { type: "rectangle", width: span, depth: 0.9 },
          },
        },
      },
      values: { span: 1.2 },
      slot,
    };
    const model: IAutoMoviePartModel = { type: "part-model", id: "bureau", root: { part } };
    assert.ok(compiler.parts.replace([model]).success);
    const relations: IPlaceRelation[] = [
      relateDistance(["suite", "chair"], ["suite", "desk"]),
      relateFacing(["suite", "chair"], ["suite", "desk"]),
      relateSupport(["suite", "lamp"], ["suite", "desk"]),
    ];
    for (const desk of [
      { part, slot },
      wide,
      { part: { type: "reference", target: "part-model", id: "bureau" }, slot },
    ] as const) {
      const place: IPlaceReading = stand(office({ ...PROPS, desk }));
      assert.deepEqual(listBrokenRelations(plain, place, relations), []);
      near(measure(place, relateSize(["suite", "desk"])), [1.2, 0.6, 0.9]);
    }
  });

  test("tells the one part of a demand that a filling breaks, and lets it stand", (): void => {
    const { met, broken } = createDoorFillings();
    const show = (model: IAutoMoviePartUse): IPlaceReading =>
      read({
        type: "environment",
        id: "shop",
        entries: [{ type: "place", id: "door", content: { type: "object", model } }],
      });
    assert.deepEqual(show(met).errors.map(describeFinding), []);
    for (const { use, kind, demand, value } of broken) {
      const place: IPlaceReading = show(use);
      // The place tells it at its slot and names the finding of the filling as the cause.
      assert.deepEqual(
        place.errors.map(({ kind, path, causes }) => [
          kind,
          path.startsWith("$.entries.door.content.model."),
          path.split(".slot.demand.")[1],
          causes?.map((cause) => cause.kind),
        ]),
        [["dependency", true, demand, [kind]]],
      );
      const told: unknown = place.errors[0]!.value;
      assert.ok(
        typeof value === "number" ? nclose(told as number, value, 1e-9) : told === value,
        `${demand}: ${String(told)}`,
      );
      assert.ok(findPlacement(place, ["door"])?.bounds, demand);
    }
  });
});

describe("controls of the relation kit", (): void => {
  test("rejects a coordinate that repeats a relation", (): void => {
    // 0.35 m of the desk, the gap and 0.25 m of the chair lie before (-2, -1).
    const wrong = (props: IOffice): IAutoMovieEnvironmentDeclaration =>
      office(
        props,
        withPiece(props, "chair", {
          relation: { type: "at", at: { x: -2, z: 0.1 }, heading: 180 },
        }),
      );
    const relations: IPlaceRelation[] = [relateDistance(["suite", "chair"], ["suite", "desk"])];
    const moved: IOffice = { ...PROPS, at: { x: 1, z: -1 } };
    assert.deepEqual(listPlaceDifferences(plain, stand(wrong(PROPS))), []);
    assert.deepEqual(listBrokenRelations(plain, stand(office(moved)), relations), []);
    // The chair ends 2.05 m beside the desk and stays 0.5 m before it.
    assert.deepEqual(listBrokenRelations(plain, stand(wrong(moved)), relations), [
      `distance of suite/chair from suite/desk: 0.5 became ${Number(Math.sqrt(2.05 * 2.05 + 0.5 * 0.5).toFixed(6))}`,
    ]);
  });

  test("rejects a branch on a name", (): void => {
    const wrong = (props: IOffice): IAutoMovieEnvironmentDeclaration =>
      office({ ...props, gap: props.names.table === "desk" ? props.gap : 0.8 });
    const renamed: IOffice = {
      ...PROPS,
      names: renameMembers(PROPS.names, { desk: "table" }),
    };
    assert.deepEqual(
      listBrokenRelations(plain, stand(wrong(renamed)), rigidRelations(PROPS).slice(0, 2), {
        kept: rigidRelations(renamed).slice(0, 2),
      }),
      ["distance of suite/chair from suite/desk: 0.5 became 0.8"],
    );
  });

  test("rejects a fixed size in metres", (): void => {
    // It takes every desk for one of 0.7 m.
    const wrong = (props: IOffice): IAutoMovieEnvironmentDeclaration =>
      office(
        props,
        withPiece(props, "chair", {
          relation: {
            type: "at",
            at: { x: props.at.x, z: props.at.z + 0.35 + props.gap + 0.25 },
            heading: 180,
          },
        }),
      );
    const relations: IPlaceRelation[] = [relateDistance(["suite", "chair"], ["suite", "desk"])];
    const moved: IOffice = { ...PROPS, at: { x: 1, z: -1 } };
    assert.deepEqual(listBrokenRelations(plain, stand(wrong(moved)), relations), []);
    const deep: IOffice = { ...PROPS, desk: { part: plainBox([1.4, 0.74, 1]) } };
    assert.deepEqual(listBrokenRelations(plain, stand(office(deep)), relations), []);
    assert.deepEqual(listBrokenRelations(plain, stand(wrong(deep)), relations), [
      "distance of suite/chair from suite/desk: 0.5 became 0.35",
    ]);
  });

  test("rejects a seed by index", (): void => {
    const wrong = (props: IOffice): IAutoMovieEnvironmentDeclaration =>
      office(
        props,
        props.stools.reduce(
          (pieces, { key }, i) =>
            pieces.map((piece) =>
              piece.id === key ? { ...piece, model: { ...STOOL, seed: i + 1 } } : piece,
            ),
          piecesOf(props),
        ),
      );
    const fewer: IOffice = { ...PROPS, stools: PROPS.stools.slice(1) };
    const relations: IPlaceRelation[] = [relateSize(["suite", "ash"])];
    assert.deepEqual(listBrokenRelations(plain, stand(office(fewer)), relations), []);
    const broken: string[] = listBrokenRelations(
      stand(wrong(PROPS)),
      stand(wrong(fewer)),
      relations,
    );
    assert.equal(broken.length, 1);
    assert.match(broken[0]!, /^size of suite\/ash: /u);
  });

  test("rejects an input without an effect", (): void => {
    const choices: Partial<IOffice> = {
      gap: 0.8,
      at: { x: -1, z: -1 },
      chair: { part: plainBox([0.6, 0.8, 0.5]) },
    };
    const idle = (template: (props: IOffice) => IAutoMovieEnvironmentDeclaration): string[] =>
      listIdleInputs((props: IOffice) => stand(template(props)), PROPS, choices);
    assert.deepEqual(idle(office), []);
    assert.deepEqual(idle((props) => office({ ...props, gap: 0.5 })), [
      "input gap: changes nothing",
    ]);
  });

  test("rejects a second door that turns with the first", (): void => {
    const wrong = (props: IOffice): IAutoMovieEnvironmentDeclaration =>
      office({
        ...props,
        doors: props.doors.map((door) => ({ ...door, open: props.doors[0]!.open })),
      });
    const shut: IOffice = {
      ...PROPS,
      doors: PROPS.doors.map((door) => (door.key === "east" ? { ...door, open: 0 } : door)),
    };
    const west: IPlaceRelation[] = [relatePassage(["house", "ground", "west"])];
    assert.deepEqual(listBrokenRelations(plain, stand(office(shut)), west), []);
    assert.deepEqual(listBrokenRelations(plain, stand(wrong(shut)), west), [
      "passage of house/ground/west: 1, 0.86, 2 became 0, 0, 0",
    ]);
  });

  test("rejects a mirrored seat whose site keeps its side", (): void => {
    const box = plainBox([1.6, 0.8, 0.6]);
    const bench: IAutoMoviePartUse = {
      part: {
        ...box,
        // A cup stands at one end of the seat and looks away from it.
        sites: {
          ...box.sites,
          cup: {
            frame: { xyz: [0.7, 0.4, 0.1], xyzw: [0, Math.SQRT1_2, 0, Math.SQRT1_2] },
            surface: { type: "point" },
          },
        },
      },
    };
    const lounge = (mirrored: boolean, whole: boolean): IPlaceReading => {
      const side: number = mirrored ? -1 : 1;
      return stand({
        type: "environment",
        id: "lounge",
        entries: [
          {
            type: "place",
            id: "set",
            content: {
              type: "furnishing",
              room: { type: "size", width: 6, depth: 6 },
              pieces: [
                {
                  id: "bench",
                  model: { ...bench, ...(mirrored && whole ? { mirror: "x" as const } : {}) },
                  relation: { type: "at", at: { x: side * 1.5, z: 0.5 }, heading: side * 30 },
                },
              ],
            },
          },
        ],
      });
    };
    const right: IPlaceReading = lounge(false, true);
    assert.deepEqual(listMirrorMisses(right, lounge(true, true)), []);
    const misses: string[] = listMirrorMisses(right, lounge(true, false));
    assert.equal(misses.length, 1);
    assert.match(misses[0]!, /^mirrored place of set\/bench\/cup: /u);
  });

  /** Where the errors of the chair stand. */
  const AT = "$.entries.suite.content.pieces.chair";

  /** A desk that nobody registered, beside which the chair cannot stand. */
  const ABSENT: IAutoMovieEnvironmentModelSource = {
    part: { type: "reference", target: "part-model", id: "absent" },
  };
  const { lamp: _, ...BARE } = PROPS;

  /** What a finding at a piece quotes: the piece as it was asked for. */
  const asked = (props: IOffice, id: string): IAutoMovieEnvironmentPiece =>
    piecesOf(props).find((piece) => piece.id === id)!;

  test("rejects a finding of another kind at the same path", (): void => {
    const props: IOffice = { ...BARE, desk: ABSENT };
    const sound: IPlaceReading = stand(office(BARE));
    // It sets the chair on a stool where the desk is missing.
    const wrong: IAutoMovieEnvironmentDeclaration = office(
      props,
      withPiece(props, "chair", { relation: { type: "at", at: { x: -4, z: 2.5 } } }),
    );
    const expected = {
      errors: [
        ["reference", "$.entries.suite.content.pieces.desk.model", "absent"],
        ["dependency", AT, asked(props, "chair")],
      ],
      gone: ["suite/desk", "suite/chair"],
    } as const;
    assert.deepEqual(listValueFaults(() => read(office(props)), sound, expected), []);
    const lines: string[] = listValueFaults(() => read(wrong), sound, {
      ...expected,
      gone: ["suite/desk"],
    });
    assert.equal(lines.length, 1);
    assert.ok(lines[0]!.startsWith(`wrong value: tells [["reference",`), lines[0]);
    const [told] = lines[0]!.split(" instead of ");
    assert.ok(told!.includes(`["placement","${AT}",`), lines[0]);
    assert.ok(!told!.includes(`["dependency",`), lines[0]);
  });

  test("rejects a declaration that throws or leaves a piece out for a wrong value", (): void => {
    // The chair stands 0.2 m in the desk, is told and stays.
    const props: IOffice = { ...PROPS, gap: -0.2 };
    const errors = [["placement", AT, asked(props, "chair")]] as const;
    const expected = { errors };
    assert.deepEqual(listValueFaults(() => read(office(props)), plain, expected), []);

    const thrown: string[] = listValueFaults(
      () => {
        if (props.gap < 0) throw new RangeError("Expected a gap");
        return read(office(props));
      },
      plain,
      expected,
    );
    assert.deepEqual(thrown, ["wrong value: throws RangeError: Expected a gap"]);

    const omitted: IAutoMovieEnvironmentPiece[] = piecesOf(props).filter(({ id }) => id !== "chair");
    assert.deepEqual(listValueFaults(() => read(office(props, omitted)), plain, expected), [
      "wrong value: leaves out suite/chair instead of nothing",
      `wrong value: tells [] instead of ${JSON.stringify(errors)}`,
    ]);
  });

  test("admits a group that is left out for an invalid count", (): void => {
    const declaration: IAutoMovieEnvironmentDeclaration = {
      type: "environment",
      id: "gym",
      entries: [
        {
          type: "place",
          id: "floor",
          content: {
            type: "furnishing",
            room: { type: "size", width: 8, depth: 4 },
            pieces: [{ id: "rack", model: DESK, relation: { type: "at", at: { x: 0, z: 1.5 } } }],
            rows: [
              {
                id: "bench",
                count: 2,
                aisle: 0.5,
                pieces: [
                  { id: "seat", model: CHAIR, relation: { type: "at", at: { x: 0, z: 0 } } },
                ],
              },
            ],
          },
        },
      ],
    };
    const sound: IPlaceReading = stand(declaration);
    const row: string[] = sound
      .environment!.placements.map(({ path }) => path.join("/"))
      .filter((name) => name !== "floor/rack");
    assert.equal(row.length, 2);
    assert.deepEqual(
      listValueFaults(() => read(changeCount(declaration, "bench", 0)), sound, {
        errors: [["placement", "$.entries.floor.content.rows.bench.count", 0]],
        gone: row,
      }),
      [],
    );
  });

  test("reports a blocked check beside its cause", (): void => {
    // The desk is missing, on which the chair and the lamp hang, and a stool lies outside.
    const props: IOffice = {
      ...PROPS,
      desk: ABSENT,
      stools: [...PROPS.stools.slice(0, 2), { key: "ash", x: 4.9 }],
    };
    const place: IPlaceReading = read(office(props));
    const missing = ["reference", "$.entries.suite.content.pieces.desk.model", "absent"];
    const blocked = (piece: string) => [
      "dependency",
      `$.entries.suite.content.pieces.${piece}`,
      asked(props, piece),
    ];
    assert.deepEqual(
      place.errors.map(({ kind, path, value }) => [kind, path, value]),
      // The findings of a layout come by their paths, after those of its things.
      [
        missing,
        ["placement", "$.entries.suite.content.pieces.ash.at.x", null],
        blocked("chair"),
        blocked("lamp"),
      ],
    );
    for (const error of place.errors.slice(2)) {
      assert.match(error.reason, /"desk" is left out/u);
      assert.equal(error.causes?.length, 1);
    }
    // The stool stands where it was asked for, and the house, its doors and the others stay.
    assert.deepEqual(
      listPlaceDifferences(plain, place).filter((line) => !line.startsWith("errors: ")),
      [
        "suite/desk: is gone",
        "suite/ash: moved by 5.9 m",
        "suite/chair: is gone",
        "suite/lamp: is gone",
        ...["desk", "desk/foot", "desk/top"].map((name) => `anchor suite/${name}: is gone`),
        "anchor suite/ash: moved by 5.9 m",
        ...["chair", "chair/foot", "chair/top", "lamp", "lamp/foot", "lamp/top"].map(
          (name) => `anchor suite/${name}: is gone`,
        ),
      ],
    );
  });

  test("measures a size against itself and never against its room", (): void => {
    const policy: IAutoMovieVisualApproximationPolicy = {
      maxRotationDegrees: 0.5,
      maxRelativePosition: 0.005,
      maxRelativeSize: 0.005,
    };
    const room = (width: number, x: number = 0, heading: number = 0): IPlaceReading =>
      stand({
        type: "environment",
        id: "shop",
        entries: [
          {
            type: "place",
            id: "set",
            content: {
              type: "furnishing",
              room: { type: "size", width: 4, depth: 4 },
              pieces: [
                {
                  id: "knob",
                  model: { part: plainBox([width, 0.1, 0.1]) },
                  relation: { type: "at", at: { x, z: 0 }, heading },
                },
              ],
            },
          },
        ],
      });
    const base: IPlaceReading = room(0.1);
    const compare = (after: IPlaceReading): string[] => listPlaceDifferences(base, after, { policy });
    assert.deepEqual(compare(room(0.1005)), []);
    assert.deepEqual(compare(room(0.101)), ["set/knob: size x 0.1 became 0.101"]);
    // 20 mm are 0.5 % of the room and a fifth of the knob.
    assert.deepEqual(compare(room(0.1, 0.0005)), []);
    assert.equal(compare(room(0.1, 0.02))[0], "set/knob: moved by 0.02 m");
    assert.deepEqual(compare(room(0.1, 0, 0.4)), []);
    assert.equal(compare(room(0.1, 0, 359.4))[0], "set/knob: turned by 0.6 degrees");
    // Half a degree either way is admitted and a five-millionth of a degree more is not.
    for (const sign of [1, -1]) {
      for (const whole of [0, 360]) {
        assert.deepEqual(compare(room(0.1, 0, whole + sign * 0.5)), []);
        assert.equal(compare(room(0.1, 0, whole + sign * 0.5000002))[0], "set/knob: turned by 0.5 degrees");
        assert.equal(compare(room(0.1, 0, whole + sign * 0.500002))[0], "set/knob: turned by 0.500002 degrees");
      }
      assert.equal(compare(room(0.1, 0, sign * 180))[0], "set/knob: turned by 180 degrees");
      assert.equal(compare(room(0.1, 0, sign * 200))[0], "set/knob: turned by 160 degrees");
    }
    assert.deepEqual(listPlaceDifferences(base, room(0.1005)), ["set/knob: size x 0.1 became 0.1005"]);
  });

  test("builds one definition for N and 2N occurrences and nothing for a repeated call", (): void => {
    const bound = (count: number, own: boolean) => {
      const counted = createWorkCounter();
      try {
        const id = (i: number): string => (own ? `stool${i}` : "stool");
        const models = Array.from({ length: own ? count : 1 }, (_, i): IAutoMoviePartModel => ({
          type: "part-model",
          id: id(i),
          // A copy of its own is a definition of its own.
          root: { part: plainBox([0.4, 0.45 + i / 1000, 0.4]) },
        }));
        assert.ok(counted.compiler.parts.replace(models).success);
        const row = (z: number): IAutoMovieEnvironmentDeclaration => ({
          type: "environment",
          id: "hall",
          entries: [
            {
              type: "place",
              id: "set",
              content: {
                type: "furnishing",
                room: { type: "size", width: 40, depth: 10 },
                pieces: Array.from({ length: count }, (_, i) => ({
                  id: `s${i}`,
                  model: { part: { type: "reference", target: "part-model", id: id(i) } } as const,
                  relation: { type: "at", at: { x: i - count / 2, z: i ? 0 : z } } as const,
                })),
              },
            },
          ],
        });
        const runs = (z: number): number => {
          const shot = readPlace(counted.compiler, row(z));
          assert.deepEqual(shot.errors, []);
          assert.ok(shot.environment);
          const api = counted.compiler.environment;
          const drawings = requireFixture(api.display(shot.environment));
          const world = requireFixture(api.collisionWorld(shot.environment));
          const bodies = [...world.anchored, ...world.movable];
          assert.equal(drawings.length, count);
          assert.equal(bodies.length, count);
          for (let i = 0; i < count; ++i) {
            const seat = findPlacement(shot, ["set", `s${i}`]);
            assert.ok(seat);
            assert.equal(seat.frame.position.z, i ? 0 : z);
            assert.ok(drawings.some(({ placement }) => placement === seat.id));
            assert.ok(bodies.some(({ entryId }) => entryId === seat.id));
          }
          return Object.values(counted.take("partModel.")).reduce((sum, n) => sum + n, 0);
        };
        return { first: runs(0), repeated: runs(0), edited: runs(1), restored: runs(0) };
      } finally {
        counted.compiler.close();
      }
    };
    const [few, many] = [bound(8, false), bound(16, false)];
    assert.ok(few.first > 0);
    assert.deepEqual(many, few);
    assert.deepEqual([few.repeated, few.edited, few.restored], [0, 0, 0]);
    // A definition for each copy costs at least one more run for each.
    assert.ok(bound(16, true).first - bound(8, true).first >= 8);
  });
});

describe("relations of a nested space", (): void => {
  const REST = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;

  /** Two copies of a plan of two rooms with a door and a table, the second turned by a quarter. */
  const street = (table: string): IAutoMoviePartSpace => {
    const room = (id: string, x: number) =>
      ({ id, outline: { type: "rectangle", x, z: 0, width: 4, depth: 4 } }) as const;
    const plan: IAutoMoviePartSpace = {
      type: "space",
      id: "plan",
      layout: {
        type: "environment",
        id: "plan",
        entries: [
          {
            type: "place",
            id: "wing",
            content: {
              type: "building",
              wallThickness: 0.2,
              slabThickness: 0.2,
              finish: FINISH,
              levels: [
                {
                  id: "ground",
                  height: 3,
                  rooms: [room("hall", 0), room("bar", 4)],
                  openings: [
                    {
                      id: "door",
                      kind: "door",
                      wall: { from: "hall", to: "bar" },
                      fill: { type: "void", width: 1, height: 2 },
                    },
                  ],
                },
              ],
            },
          },
        ],
      },
      places: [
        {
          name: "table",
          frame: { ...REST, xyz: [2, 0.37, 2] },
          use: { part: { type: "reference", target: "part-model", id: table } },
        },
      ],
      openings: [
        {
          path: ["wing", "ground", "door"],
          use: { part: plainDoor() },
          mount: "mount",
          cut: [
            [-0.5, 0],
            [0.5, 0],
            [0.5, 2],
            [-0.5, 2],
          ],
          passage: "gate",
          controls: ["swing"],
        },
      ],
    };
    return {
      type: "space",
      id: "street",
      places: [],
      children: [
        { name: "near", frame: REST, space: plan },
        {
          name: "far",
          frame: { xyz: [20, 0, 0], xyzw: [0, Math.SQRT1_2, 0, Math.SQRT1_2] },
          space: plan,
        },
      ],
    };
  };

  /** The street with a load on the table of one copy. */
  const loaded = (table: string, copy: string): IAutoMovieEnvironmentDeclaration => ({
    type: "environment",
    id: "town",
    space: street(table),
    entries: [
      {
        type: "place",
        id: "crate",
        place: { on: [copy, "table", "top"], by: ["foot"] },
        content: { type: "object", model: { part: plainBox([0.3, 0.3, 0.3]) } },
      },
    ],
  });

  const register = (session: AutoMovieCompiler, id: string): void => {
    const model: IAutoMoviePartModel = {
      type: "part-model",
      id,
      root: { part: plainBox([1, 0.74, 1]) },
    };
    assert.ok(session.parts.replace([model]).success);
  };

  test("enters two turned copies of a nested space by a renamed reference", (): void => {
    const [first, second] = [createWorkCounter(), createWorkCounter()];
    try {
      // Neither session knows the name of the other.
      register(first.compiler, "bureau");
      register(second.compiler, "counter");
      const renamed: IAutoMovieEnvironmentDeclaration = renameMembers(loaded("bureau", "far"), {
        bureau: "counter",
      });
      assert.deepEqual(renamed, loaded("counter", "far"));
      const before: IPlaceReading = readPlace(first.compiler, loaded("bureau", "far"));
      const after: IPlaceReading = readPlace(second.compiler, renamed);
      assert.deepEqual(before.errors.map(describeFinding), []);
      assert.deepEqual(listPlaceDifferences(before, after), []);

      // A quarter turn sends (2, 2) to (2, -2) and the copy stands at x = 20.
      const { x, y, z } = findPlacement(after, ["crate"])!.frame.position;
      near([x, y, z], [22, 0.74 + 0.15, -2]);
      const other: IPlaceReading = readPlace(second.compiler, loaded("counter", "near"));
      const at = findPlacement(other, ["crate"])!.frame.position;
      near([at.x, at.y, at.z], [2, 0.74 + 0.15, 2]);
      for (const [place, bearer, bare] of [
        [after, "far", "near"],
        [other, "near", "far"],
      ] as const) {
        near(measure(place, relateSupport(["crate"], [bearer, "table"])), [1, 1]);
        near(measure(place, relateSupport(["crate"], [bare, "table"])), [1, 0]);
      }

      // Each copy is entered by its own door, and an open one says nothing of the other.
      const space: IAutoMoviePartSpace = street("counter");
      for (const copy of ["near", "far"]) {
        const through = (swing: number): number => {
          const passage = second.compiler.parts.passage(space, [copy, "wing", "ground", "door"], {
            swing,
          });
          assert.ok(passage.success, JSON.stringify(!passage.success && passage.errors));
          return passage.value.length;
        };
        assert.deepEqual([through(0), through(90)], [0, 1]);
      }
    } finally {
      first.compiler.close();
      second.compiler.close();
    }
  });

  test("keeps the motion of a scene that fails", (): void => {
    const session = createWorkCounter();
    try {
      register(session.compiler, "bureau");
      const scene = (
        path: readonly [string, ...string[]],
        places: IAutoMoviePartSpace["places"] = [],
      ): IAutoMoviePartScene => ({
        space: { ...street("bureau"), places },
        bodies: [
          {
            id: "table",
            fixed: true,
            rig: { type: "reference", target: "part-model", id: "bureau" },
            replaces: { path, iterations: [] },
          },
        ],
        bindings: [],
        attachments: [],
        statements: [],
        seconds: 1,
        body: "table",
        request: { ports: ["mount"], controls: [] },
      });
      const sound = session.compiler.parts.scene(scene(["far", "table"]));
      assert.ok(sound.success, JSON.stringify(!sound.success && sound.errors));
      sound.value.close();
      // A lamp that nobody registered fails the scene and leaves its table to move.
      const lamp = {
        name: "lamp",
        frame: REST,
        use: { part: { type: "reference", target: "part-model", id: "absent" } },
      } as const;
      const failed = session.compiler.parts.scene(scene(["far", "table"], [lamp]));
      const again = session.compiler.parts.scene(scene(["far", "table"], [lamp]));
      assert.ok(!failed.success && !again.success);
      assert.equal(failed.value, null);
      assert.deepEqual(
        failed.errors.map(({ kind, value }) => [kind, value]),
        [["reference", "absent"]],
      );
      assert.ok(failed.motion);
      assert.equal(failed.motion.bodies.length, 1);
      assert.deepEqual(again.motion, failed.motion);

      // A body that stands for nothing in the space has no motion to keep.
      const lost = session.compiler.parts.scene(scene(["far", "desk"]));
      assert.ok(!lost.success && lost.value === null && !lost.motion);
      assert.deepEqual(
        lost.errors.map(({ kind, value }) => [kind, value]),
        [["reference", "far/desk"]],
      );
    } finally {
      session.compiler.close();
    }
  });
});
