import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieModelPlace,
  IAutoMoviePartOpening,
  IAutoMoviePartSpace,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieEnvironmentBuilding,
  AutoMovieEnvironmentCourt,
  AutoMovieEnvironmentFocus,
  AutoMovieEnvironmentGate,
  AutoMovieEnvironmentLayout,
  AutoMovieEnvironmentNetwork,
  AutoMovieEnvironmentOpening,
  AutoMovieEnvironmentRoom,
  AutoMovieEnvironmentSite,
  AutoMovieEnvironmentSpace,
  AutoMovieEnvironmentSpine,
  AutoMovieEnvironmentStack,
  AutoMovieEnvironmentStructure,
  AutoMovieEnvironmentTiers,
} from "../../index";
import { plainBox } from "./place-changes/plainBox";
import { plainDoor } from "./place-changes/plainDoor";
import { routeCart } from "./place-changes/routeCart";

type Path = readonly [string, ...string[]];
type States = readonly (readonly [path: Path, value: number])[];

const at = (x: number, z = 0) => ({ xyz: [x, 0, z], xyzw: [0, 0, 0, 1] }) as const;
const finish = { color: "#887766", roughness: 0.6 };
/** The tip lies one leaf's width, 0.9 m, from its hinge, so a quarter turn carries it this far. */
const QUARTER: number = 0.9 * Math.SQRT2;
const TOLERANCE = 0.0005;

const town = (space: IAutoMoviePartSpace): IAutoMovieEnvironmentDeclaration =>
  ({ type: "environment", id: "town", entries: [], space });
const inRoom = (content: IAutoMovieEnvironmentFurnishing): IAutoMovieEnvironmentDeclaration =>
  ({ type: "environment", id: "town", entries: [{ type: "place", id: "room", content }] });
/** Open the installed doors of these houses by a quarter turn. */
const ajar = (houses: readonly string[]): States => houses.map((id) => [[id, "ground", "door"], 90] as const);

/** Compile a place and set the controls named `swing`. All others stay at home. */
function pose(owner: AutoMovieCompiler, declaration: IAutoMovieEnvironmentDeclaration, states: States = []) {
  const rest = owner.environment.compile(declaration);
  assert.ok(rest.success, JSON.stringify(!rest.success && rest.errors));
  if (states.length === 0) return rest.value;
  const posed = owner.environment.pose({
    environment: rest.value, at: 0, states: states.map(([path, value]) => ({ path, state: { swing: [value] } })),
  });
  assert.ok(posed.success, JSON.stringify(!posed.success && posed.errors));
  return posed.value;
}

/** Read the frame, the tip and the drawn parts of each named door. */
function doors(
  owner: AutoMovieCompiler, declaration: IAutoMovieEnvironmentDeclaration, paths: readonly Path[], states?: States,
) {
  const place = pose(owner, declaration, states);
  const display = owner.environment.display(place);
  assert.ok(display.success, JSON.stringify(!display.success && display.errors));
  return paths.map((path) => {
    const row = place.placements.find((one) => JSON.stringify(one.path) === JSON.stringify(path));
    assert.ok(row, JSON.stringify(place.placements.map((one) => one.path)));
    const tip = owner.environment.anchor({ environment: place, path: [...path, "tip"] });
    assert.ok(tip.success, JSON.stringify(!tip.success && tip.errors));
    const drawn = display.value.filter(({ placement }) => placement === row.id)
      .flatMap(({ model }) => model.parts.map(({ transform }) => transform));
    assert.equal(drawn.length, 3);
    return { frame: row.frame, tip: tip.value.frame.position, drawn };
  });
}

type Door = ReturnType<typeof doors>[number];

function travel(before: Door, after: Door): number {
  const { x, y, z } = before.tip;
  return Math.hypot(after.tip.x - x, after.tip.y - y, after.tip.z - z);
}

/** Pose each door alone. The middle one slides by 0.5 m where it is replaced, and turns elsewhere. */
function isolate(
  make: (replaced: boolean) => IAutoMovieEnvironmentDeclaration, paths: readonly [Path, Path, Path],
): void {
  using owner = new AutoMovieCompiler();
  const rest = doors(owner, make(true), paths);
  for (const [index, value, distance] of [[0, 90, QUARTER], [1, 0.5, 0.5], [2, 90, QUARTER]] as const) {
    using fresh = new AutoMovieCompiler();
    const states = [[paths[index], value]] as const;
    const open = doors(owner, make(true), paths, states);
    assert.deepEqual(open, doors(fresh, make(true), paths, states));
    for (const [i, door] of open.entries())
      if (i !== index) assert.deepEqual(door, rest[i]);
      else {
        assert.deepEqual(door.frame, rest[i]!.frame);
        assert.ok(nclose(travel(rest[i]!, door), distance, TOLERANCE), JSON.stringify([rest[i], door]));
        assert.notDeepEqual(door.drawn, rest[i]!.drawn);
      }
  }
  const closed = doors(owner, make(false), paths);
  const turned = doors(owner, make(false), paths, [[paths[1], 90]]);
  assert.ok(nclose(travel(closed[1]!, turned[1]!), QUARTER, TOLERANCE));
  for (const i of [0, 2]) assert.deepEqual(turned[i], closed[i]);
  assert.deepEqual(doors(owner, make(true), paths), rest);
}

const cell = (part = plainDoor()): IAutoMoviePartSpace =>
  ({ type: "space", id: "cell", places: [{ name: "door", frame: at(0), use: { part } }] });
const sliding = plainDoor({ joint: "slide" });

for (const kind of ["Court", "Spine", "Stack", "Tiers"] as const)
  test(kind + ".compose poses one replaced cell apart from the controls of its siblings", () => {
    const door = (key: string): Path => kind === "Court" ? ["hub", "bay", key, "door"] : ["bay", key, "door"];
    isolate((replaced) => {
      const common = { id: "row", cells: {
        name: "bay", keys: ["a", "b", "c"], space: cell(),
        byKey: replaced ? { b: { space: cell(sliding) } } : undefined,
      } };
      if (kind === "Court") return town(AutoMovieEnvironmentCourt.compose({
        ...common, radius: 5, middle: { name: "hub", frame: at(0), space: cell() },
      }));
      if (kind === "Spine") return town(AutoMovieEnvironmentSpine.compose({
        ...common, spacing: 2, course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 6 }] },
      }));
      if (kind === "Stack") return town(AutoMovieEnvironmentStack.compose({ ...common, height: 3, links: [] }));
      return town(AutoMovieEnvironmentTiers.compose({
        ...common, rise: 1, run: 2, sights: [],
        stage: { name: "stage", frame: at(0, -3), use: { part: plainBox([0.5, 0.5, 0.5]) } },
      }));
    }, [door("a"), door("b"), door("c")]);
  });

test("Focus.compose poses one replaced station apart from the controls of its siblings", () => {
  isolate((replaced) => inRoom(AutoMovieEnvironmentFocus.compose({
    room: { type: "size", width: 12, depth: 12 },
    focus: { id: "table", model: plainBox([1, 0.7, 1]), relation: { type: "at", at: { x: 0, z: 0 } } },
    stations: { id: "seat", model: plainDoor(), relation: {
      keys: ["a", "b", "c"], gap: 2, byKey: replaced ? { b: { part: sliding } } : undefined,
    } },
  })), [["room", "seat", "a"], ["room", "seat", "b"], ["room", "seat", "c"]]);
});

test("Room.furnishedRoom poses one replaced group apart from the controls of its siblings", () => {
  isolate((replaced) => inRoom(AutoMovieEnvironmentRoom.furnishedRoom({
    room: { type: "size", width: 8, depth: 6 },
    rows: [{
      id: "bank", keys: ["a", "b", "c"], lead: "door", wall: "-z", gap: 0.5, along: { align: "start" },
      pieces: [{ id: "door", model: plainDoor(), relation: { type: "at", at: { x: 0, z: 0 } } }],
      byKey: replaced ? { b: { door: { part: sliding } } } : undefined,
    }],
  })), [["room", "bank-a"], ["room", "bank-b"], ["room", "bank-c"]]);
});

test("Gate.compose keeps the state of a keyed threshold when its sibling moves or leaves", () => {
  using owner = new AutoMovieCompiler();
  const make = (inner: number | null) => {
    const copies = [
      { key: "outer", frame: at(0) }, ...(inner === null ? [] : [{ key: "inner", frame: at(inner) }]),
    ];
    return town(AutoMovieEnvironmentGate.compose({
      id: "airlock", maxActive: 1, thresholds: [
        { control: "swing", active: [10, 90], placement: {
          name: "pair", frame: at(0), use: { part: plainDoor(), copies },
        } },
        { control: "swing", active: [10, 90], placement: { name: "side", frame: at(9), use: { part: plainDoor() } } },
      ],
    }));
  };
  const outer: Path = ["pair", "outer"];
  const inner: Path = ["pair", "inner"];
  const side: Path = ["side"];
  const states = [[outer, 90]] as const;
  const read = (session: AutoMovieCompiler, x: number | null) =>
    doors(session, make(x), x === null ? [outer, side] : [outer, side, inner], states);
  const before = read(owner, 2);
  // The hinge is 0.45 m to the left of the way, and the leaf opens toward -Z.
  const near = (door: Door, x: number, z: number) => assert.ok(
    nclose(door.tip.x, x, TOLERANCE) && nclose(door.tip.y, 1, TOLERANCE) && nclose(door.tip.z, z, TOLERANCE),
    JSON.stringify(door.tip),
  );
  near(before[0]!, -0.45, -0.9);
  near(before[1]!, 9.45, 0);
  near(before[2]!, 2.45, 0);
  for (const x of [4, null]) {
    using fresh = new AutoMovieCompiler();
    const after = read(owner, x);
    assert.deepEqual(after, read(fresh, x));
    assert.deepEqual(after.slice(0, 2), before.slice(0, 2));
    if (x !== null) near(after[2]!, 4.45, 0);
    assert.deepEqual(read(owner, 2), before);
  }
});

/** A stand whose top a route may name, and a door beside it. */
const stand = (name: string, x: number, z: number): IAutoMoviePartSpace["places"][number] => {
  const block = plainBox([0.4, 0.4, 0.4]);
  return { name, frame: at(x, z), use: { part: {
    ...block, ports: { ...block.ports, top: {
      frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "support",
    } as const },
  } } };
};

/** Walk between two ports. The answer is the links that were taken, or the kinds of the faults. */
function walk(
  owner: AutoMovieCompiler, declaration: IAutoMovieEnvironmentDeclaration, states: States, from: string, to: string,
) {
  const route = owner.environment.linkRoute({
    environment: pose(owner, declaration, states), from, to, body: routeCart(0.375, 1),
  });
  if (route.success) return [route.value.length, ...route.value.pieces.map(({ connectorId }) => connectorId)];
  assert.equal(route.value, null);
  return route.errors.map(({ kind }) => kind);
}

test("Stack.compose closes the crossing of one floor and keeps the other open", () => {
  using owner = new AutoMovieCompiler();
  const floor: IAutoMoviePartSpace = {
    ...cell(), places: [stand("front", 0, -2), ...cell().places, stand("back", 0, 2)],
    ports: {
      in: { anchor: ["front", "top"], accepts: "both" }, out: { anchor: ["back", "top"], accepts: "both" },
    },
  };
  const place = town(AutoMovieEnvironmentStack.compose({
    id: "tower", height: 3, cells: { name: "bay", keys: ["low", "high"], space: floor },
    links: ["low", "high"].map((key) => ({
      id: key, from: ["bay", key, "in"], to: ["bay", key, "out"], width: 1, height: 2.5,
      control: ["bay", key, "door", "swing"],
    })),
  }));
  const read = (session: AutoMovieCompiler, open: readonly string[]) => ["low", "high"].map((key) => walk(
    session, place, open.map((name) => [["bay", name, "door"], 90]), `town/bay/${key}/in`, `town/bay/${key}/out`,
  ));
  const shut = ["disconnected"];
  for (const open of [["low"], ["high"], ["low", "high"], []]) {
    using fresh = new AutoMovieCompiler();
    const answer = read(owner, open);
    assert.deepEqual(answer, ["low", "high"].map((key) => open.includes(key) ? [4, key] : shut));
    assert.deepEqual(read(fresh, open), answer);
  }
});

test("Network.compose keeps the independent path when one gate shuts", () => {
  using owner = new AutoMovieCompiler();
  const node = (name: string, x: number, z = 0) => ({ name, frame: at(x, z), space: {
    type: "space", id: "porch", places: [stand("stand", 0, 0), { name: "gate", frame: at(0, -3), use: { part: plainDoor() } }],
    ports: { wait: { anchor: ["stand", "top"], accepts: "both" } },
  } as const satisfies IAutoMoviePartSpace });
  const clear = { width: 1, height: 2.5 };
  const place = town(AutoMovieEnvironmentNetwork.compose({
    id: "crossing", nodes: [node("west", -2), node("middle", 0, 1.5), node("east", 2)],
    links: [
      { id: "cross", from: ["west", "wait"], to: ["east", "wait"], control: ["west", "gate", "swing"], ...clear },
      { id: "first", from: ["west", "wait"], to: ["middle", "wait"], ...clear },
      { id: "last", from: ["middle", "wait"], to: ["east", "wait"], control: ["east", "gate", "swing"], ...clear },
    ],
  }));
  const read = (session: AutoMovieCompiler, open: readonly string[]) => walk(
    session, place, open.map((name) => [[name, "gate"], 90]), "town/west/wait", "town/east/wait",
  );
  // The direct way is 4 m long and the detour 2.5 m twice.
  for (const [open, expected] of [
    [["west", "east"], [4, "cross"]], [["west"], [4, "cross"]], [["east"], [5, "first", "last"]],
    [["middle"], ["disconnected"]], [[], ["disconnected"]], [["east"], [5, "first", "last"]],
  ] as const) {
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(read(owner, open), expected);
    assert.deepEqual(read(fresh, open), expected);
  }
});

const install = (...path: [string, ...string[]]): IAutoMoviePartOpening => AutoMovieEnvironmentSite.opening({
  path, use: plainDoor(), mount: "mount", controls: ["swing"], width: 1, height: 2,
});

/** The narrowest section of every link that names one of these places. */
function widths(
  owner: AutoMovieCompiler, declaration: IAutoMovieEnvironmentDeclaration, names: readonly string[], states: States = [],
) {
  const graph = owner.environment.routeGraph(pose(owner, declaration, states));
  assert.ok(graph.success, JSON.stringify(!graph.success && graph.errors));
  return names.map((name) => {
    const links = graph.value.links.filter(({ connectorId }) => connectorId.split("/").includes(name));
    assert.equal(links.length, 2, JSON.stringify(graph.value.links.map(({ connectorId }) => connectorId)));
    const [first, second] = links.map(({ sections }) => Math.min(...sections.map(({ width }) => width)));
    assert.equal(first, second);
    return first!;
  });
}

function assertWidths(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  for (const [i, width] of actual.entries())
    assert.ok(nclose(width, expected[i]!, TOLERANCE), JSON.stringify({ actual, expected }));
}

/** Two houses 10 m apart, each with a door in its front and a bridge fitted to that door. */
function bridges(): IAutoMovieEnvironmentDeclaration {
  const house = AutoMovieEnvironmentLayout.building({
    color: finish.color, wallThickness: 0.15, slabThickness: 0.1,
    levels: [{
      id: "ground", height: 3, rooms: { hall: { type: "rectangle", value: { x: 0, z: 0, width: 4, depth: 4 } } },
      openings: [{
        id: "door", kind: "passage", between: { from: "hall", to: null }, offset: 0,
        edge: { from: { x: 0, z: 0 }, to: { x: 4, z: 0 } }, width: 1, height: 2,
      }],
    }],
  });
  const sides = [["west", 0], ["east", 10]] as const;
  return town(AutoMovieEnvironmentSite.passage({
    id: "street",
    entries: sides.flatMap(([id, x]): IAutoMovieEnvironmentEntry[] => [
      { type: "place", id, place: { offset: { x, y: 0, z: 0 } }, content: house },
      { type: "place", id: id + "-far", place: { offset: { x: x + 2, y: 0, z: -4 } }, content: {
        type: "mass", outline: { type: "rectangle", x: 40, z: 0, width: 1, depth: 1 }, height: 1, finish,
      } },
    ]),
    passages: sides.map(([id]) => ({ id: id + "-span", passage: {
      from: { opening: [id, "ground", "door"] }, to: [id + "-far"], form: { type: "bridge", thickness: 0.1 },
      width: 0.6, color: finish.color,
    } })),
    openings: sides.map(([id]) => install(id, "ground", "door")),
  }));
}

test("a retained bridge reader selects one opening at the boundary and restores it on rewind", () => {
  const west = ["west", "ground", "door"] as const;
  const east = ["east", "ground", "door"] as const;
  const prepared = (() => {
    using owner = new AutoMovieCompiler();
    const environment = pose(owner, bridges());
    const paths: Path[] = [west];
    const read = owner.environment.preparePose!(environment, paths);
    paths[0] = east;
    const changed = owner.environment.compile({ type: "environment", id: "town", entries: [] });
    assert.ok(changed.success);
    return { api: owner.environment, read };
  })();
  const states = [
    { path: west, from: 1, state: { swing: [60] } },
    { path: west, from: 1, state: { swing: [90] } },
    { path: west, from: 2, state: { swing: [0] } },
  ];
  for (const [at, open] of [
    [0, false], [1 - Number.EPSILON / 2, false], [1, true], [2 - Number.EPSILON, true], [2, false], [1, true], [0, false],
  ] as const) {
    using fresh = new AutoMovieCompiler();
    const expected = pose(fresh, bridges(), open ? [[west, 90]] : []);
    const result = prepared.read({ states, at });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    const graph = prepared.api.routeGraph(result.value);
    assert.ok(graph.success);
    assert.deepEqual(graph, fresh.environment.routeGraph(expected));
    const display = prepared.api.display(result.value);
    assert.deepEqual(display, fresh.environment.display(expected));
    assert.ok(display.success);
    for (const path of [west, east]) {
      const placement: IAutoMovieEnvironment.IPlacement | undefined =
        result.value.placements.find((row) => JSON.stringify(row.path) === JSON.stringify(path));
      assert.ok(placement);
      const sites: readonly IAutoMovieModelPlace[] | null | undefined =
        display.value.find((row: IAutoMovieCompilerEnvironment.IDraw): boolean =>
          row.placement === placement.id)?.model.affordances;
      assert.ok(sites);
      const hinge: IAutoMovieModelPlace | undefined = sites.find((site) => site.id === "swing");
      assert.ok(hinge && "kind" in hinge && hinge.kind === "hinge");
      assert.deepEqual(hinge.frame.translation, { x: -0.45, y: 1, z: 0 });
      assert.equal(hinge.travel, 120);
      const tip: IAutoMovieModelPlace | undefined = sites.find((site) => site.id === "tip");
      assert.ok(tip);
      const turned = path === west && open;
      assert.ok(nclose(tip.frame.translation.x, turned ? -0.45 : 0.45, TOLERANCE));
      assert.ok(nclose(tip.frame.translation.z, turned ? -0.9 : 0, TOLERANCE));
    }
    if (!open) {
      const explicit = pose(fresh, bridges(), [[west, 0]]);
      assert.deepEqual(fresh.environment.display(explicit), display);
      assert.deepEqual(fresh.environment.routeGraph(explicit), graph);
      assert.deepEqual(fresh.environment.collisionWorld(explicit), fresh.environment.collisionWorld(expected));
    }
    assert.deepEqual(prepared.api.collisionWorld(result.value), fresh.environment.collisionWorld(expected));
    for (const [name, width] of [["west-span", open ? 0.6 : 0], ["east-span", 0]] as const) {
      const links = graph.value.links.filter(({ connectorId }) => connectorId.split("/").includes(name));
      assertWidths(links.map(({ sections }) => Math.min(...sections.map((section) => section.width))), [width, width]);
    }
  }
  const invalid = {
    at: 1, states: [...states, { path: east, state: { swing: [90] } }], released: ["unknown"],
  };
  const partial = prepared.read(invalid);
  assert.ok(!partial.success && partial.value);
  assert.deepEqual(partial.errors.map(({ segments }) => segments), [["states", 3, "path"], ["released", 0]]);
  assert.deepEqual(partial.errors.map(({ producer, kind, value, reason }) => [producer, kind, value, reason]), [
    ["environment.pose", "placement", null, "Select this placement before reading its pose."],
    ["environment.pose", "placement", null, "No releasable placement unknown"],
  ]);
  assert.deepEqual(partial.warnings ?? [], []);
  using clean = new AutoMovieCompiler();
  const freshRead = clean.environment.preparePose!(pose(clean, bridges()), [west]);
  assert.deepEqual(freshRead(invalid), partial);
  const restored = prepared.read({ at: 1, states });
  assert.ok(restored.success);
  assert.deepEqual(restored.warnings ?? [], []);
  assert.deepEqual(partial.value, restored.value);
  assert.deepEqual(prepared.read(invalid), partial);
});

test("Feature.passage narrows a fitted end by the posed leaf", () => {
  using owner = new AutoMovieCompiler();
  const place = bridges();
  const read = (session: AutoMovieCompiler, angle: number) => {
    const states: States = [[["west", "ground", "door"], angle]];
    const [width] = widths(session, place, ["west-span"], states);
    const environment = pose(session, place, states);
    const graph = session.environment.routeGraph(environment);
    assert.ok(graph.success);
    const link = graph.value.links.find(({ connectorId }) => connectorId.split("/").includes("west-span"))!;
    const route = session.environment.linkRoute({
      environment, from: link.from, to: link.to, body: routeCart(0.25, 0.9),
    });
    return { width: width!, faults: route.success ? [] : route.errors.map(({ kind }) => kind) };
  };
  // The leaf, 0.04 m thick, reaches 0.9 cos + 0.02 sin from its hinge, 0.45 m left of the middle.
  const turn = 75 * Math.PI / 180;
  const partly = 2 * (0.45 - 0.9 * Math.cos(turn) - 0.02 * Math.sin(turn));
  for (const [angle, width, faults] of [
    [0, 0, ["disconnected"]], [60, 0, ["disconnected"]], [75, partly, ["width"]], [90, 0.6, []], [0, 0, ["disconnected"]],
  ] as const) {
    using fresh = new AutoMovieCompiler();
    const answer = read(owner, angle);
    assertWidths([answer.width], [width]);
    assert.deepEqual(answer.faults, faults);
    assert.deepEqual(read(fresh, angle), answer);
  }
});

test("Site.passage shuts one crossing by its installed leaf and keeps the other", () => {
  using owner = new AutoMovieCompiler();
  const place = bridges();
  for (const [open, expected] of [
    [["west"], [0.6, 0]], [["east"], [0, 0.6]], [["west", "east"], [0.6, 0.6]], [[], [0, 0]], [["west"], [0.6, 0]],
  ] as const) {
    using fresh = new AutoMovieCompiler();
    const answer = widths(owner, place, ["west-span", "east-span"], ajar(open));
    assertWidths(answer, expected);
    assert.deepEqual(widths(fresh, place, ["west-span", "east-span"], ajar(open)), answer);
  }
});

test("Structure.building shuts the leaf of one of two equal buildings and keeps the other open", () => {
  using owner = new AutoMovieCompiler();
  const building = {
    color: finish.color, wallThickness: 0.15, slabThickness: 0.1,
    levels: [{
      id: "ground", height: 3, rooms: {
        hall: { type: "rectangle", value: { x: 0, z: 0, width: 4, depth: 4 } },
        study: { type: "rectangle", value: { x: 4, z: 0, width: 4, depth: 4 } },
      },
      openings: [{
        id: "door", kind: "passage", between: { from: "hall", to: "study" }, offset: 0, width: 1, height: 2,
        edge: { from: { x: 4, z: 0 }, to: { x: 4, z: 4 } },
      }],
    }],
  } as const satisfies AutoMovieEnvironmentLayout.IBuildingProps;
  const place = town(AutoMovieEnvironmentStructure.building({
    id: "estate", buildingId: "west", building,
    entries: [{
      type: "place", id: "east", place: { offset: { x: 20, y: 0, z: 0 } },
      content: AutoMovieEnvironmentLayout.building(building),
    }],
    openings: ["west", "east"].map((id) => install(id, "ground", "door")),
  }));
  // A leaf at a quarter turn covers half of its 0.04 m beside the hinge on one side of the middle.
  for (const [open, expected] of [
    [["west"], [0.86, 0]], [["east"], [0, 0.86]], [["west", "east"], [0.86, 0.86]], [["west"], [0.86, 0]],
  ] as const) {
    using fresh = new AutoMovieCompiler();
    const answer = widths(owner, place, ["west", "east"], ajar(open));
    assertWidths(answer, expected);
    assert.deepEqual(widths(fresh, place, ["west", "east"], ajar(open)), answer);
  }
});

test("Opening.betweenRooms keeps a bare opening clear beside one that is installed and posed", () => {
  using owner = new AutoMovieCompiler();
  const room = (id: string, x: number) =>
    ({ id, outline: { type: "rectangle", x, z: 0, width: 4, depth: 4 } }) as const;
  const gap = (id: string, from: string, to: string) =>
    AutoMovieEnvironmentOpening.betweenRooms({ id, kind: "passage", from, to, width: 1, height: 2 });
  const make = (installed: boolean) => town(AutoMovieEnvironmentSpace.compose({
    id: "suite", places: [],
    layout: AutoMovieEnvironmentLayout.create({ id: "plan", entries: [{
      type: "place", id: "house", content: AutoMovieEnvironmentBuilding.building({
        wallThickness: 0.15, slabThickness: 0.1, finish,
        levels: [{
          id: "ground", height: 3, rooms: [room("hall", 0), room("study", 4), room("annex", 8)],
          openings: [gap("west", "hall", "study"), gap("east", "study", "annex")],
        }],
      }),
    }] }),
    openings: installed ? [install("house", "ground", "west")] : [],
  }));
  for (const [installed, angle, west] of [
    [true, 0, 0], [true, 90, 0.86], [false, 0, 1], [true, 90, 0.86], [true, 0, 0],
  ] as const) {
    using fresh = new AutoMovieCompiler();
    const states: States = angle === 0 ? [] : [[["house", "ground", "west"], angle]];
    const answer = widths(owner, make(installed), ["west", "east"], states);
    assertWidths(answer, [west, 1]);
    assert.deepEqual(widths(fresh, make(installed), ["west", "east"], states), answer);
  }
});
