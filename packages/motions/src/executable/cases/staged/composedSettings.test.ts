import { AutoMovieArchetypeDoor, AutoMovieArchetypePart, AutoMovieArchetypeTable } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieEnvironmentBuilding,
  AutoMovieEnvironmentOpening,
  AutoMovieEnvironmentRoom,
  AutoMovieEnvironmentSpace,
} from "@automovie/environments";
import { AutoMovieHumanParameters } from "@automovie/human";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentOpening,
  IAutoMovieError,
  IAutoMoviePart,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingGroup,
  IAutoMovieStagingRelation,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionTravel } from "../../../index";

function sound<T, F>(answer: IAutoMovieResult<T, IAutoMovieError, F>): T {
  if (!answer.success) assert.fail(JSON.stringify(answer));
  return answer.value;
}

function block(width: number, height: number, depth: number): IAutoMoviePart {
  return AutoMovieArchetypePart.leaf({
    element: { shape: { type: "box", width, height, depth }, weight: { type: "density", kgPerM3: 400 } },
    ports: {},
  });
}

function room(id: string, openings: readonly IAutoMovieEnvironmentOpening[]): IAutoMovieEnvironmentLevel {
  return {
    id, height: 3, openings,
    rooms: [
      { id: "work", outline: { type: "rectangle", x: -2, z: -4, width: 4, depth: 4 } },
      { id: "hall", outline: { type: "rectangle", x: -2, z: 0, width: 4, depth: 4 } },
    ],
  };
}

function floorPlan(levels: readonly IAutoMovieEnvironmentLevel[]): IAutoMovieEnvironmentDeclaration {
  return {
    type: "environment", id: "plan",
    entries: [{
      id: "house", type: "place",
      content: AutoMovieEnvironmentBuilding.building({
        levels, wallThickness: 0.2, slabThickness: 0.2,
        finish: { color: "#cbc1ab", metallic: 0, roughness: 0.7 },
      }),
    }],
  };
}

function passage(width: number): IAutoMovieEnvironmentOpening {
  return AutoMovieEnvironmentOpening.betweenRooms({
    id: "way", kind: "passage", from: "work", to: "hall", width, height: 2.2,
  });
}

test("a supplied kitchen moves its chopping board with the counter", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const plan = floorPlan([room("ground", [passage(1)])]);
    const counter = AutoMovieArchetypeTable.part({ kind: "counter", height: 0.9, length: 1.6, depth: 0.6, mass: 40 });
    const board = block(0.4, 0.02, 0.3);
    for (const x of [-0.5, 0.5, -0.5]) {
      const furnishing = AutoMovieEnvironmentRoom.furnishedRoom({
        room: { type: "room", room: ["house", "ground", "work"] },
        pieces: [
          { id: "counter", model: counter, relation: { type: "at", at: { x, z: 0 } } },
          { id: "board", model: board, relation: { type: "on", piece: "counter", site: "top" } },
        ],
      });
      const place = sound(compiler.environment.compile({
        ...plan, entries: [...plan.entries, { id: "kitchen", type: "place", content: furnishing }],
      }));
      const items = place.placements.filter(({ path }) => path[0] === "kitchen");
      assert.deepEqual(items.map(({ path }) => path), [["kitchen", "counter"], ["kitchen", "board"]]);
      const [base, top] = items;
      assert.ok(base?.bounds && top?.bounds);
      const at = top.frame.position;
      assert.ok(Math.abs(at.x - x) <= 0.001, JSON.stringify(at));
      assert.ok(Math.abs(at.y - 0.91) <= 0.0001, JSON.stringify(at));
      const support = sound(compiler.environment.anchor({ environment: place, path: ["kitchen", "counter", "top"] }));
      assert.ok(Math.abs(support.frame.position.x - x) <= 0.001);
      assert.ok(Math.abs(top.bounds.min.y - support.frame.position.y) <= 0.0001);
      assert.ok(Math.abs(top.bounds.min.y - base.bounds.max.y) <= 0.0001);
      assert.deepEqual(sound(compiler.environment.display(place)).map(({ placement }) => placement)
        .filter((id) => id.startsWith("plan/kitchen/")).sort(), [top.id, base.id]);
    }
  } finally {
    compiler.close();
  }
});

test("furnishes distinct literal room paths through moves, entry reversal and a missing level", () => {
  const desk = AutoMovieArchetypeTable.part({ kind: "counter", height: 0.9, length: 1.6, depth: 0.6, mass: 40 });
  const wing = (id: string, floor: string, x: number, turned: boolean) => ({
    id, type: "place", place: { offset: { x, y: 0, z: 0 }, turn: turned ? { x: 0, y: 1, z: 0, w: 0 } : level },
    content: AutoMovieEnvironmentBuilding.building({
      wallThickness: 0.2, slabThickness: 0.2, finish: { color: "#cbc1ab" },
      levels: [{ id: floor, height: 3, rooms: [
        { id: "R", outline: { type: "rectangle", x: -2, z: -2, width: 4, depth: 4 } },
      ] }],
    }),
  } as const);
  const office = (id: string, building: string, floor: string) => ({
    id, type: "place",
    content: AutoMovieEnvironmentRoom.furnishedRoom({
      room: { type: "room", room: [building, floor, "R"] },
      pieces: [{ id: "desk", model: desk, relation: { type: "at", at: { x: 0.5, z: 0.25 } } }],
    }),
  } as const);
  const read = (compiler: AutoMovieCompiler, moved: boolean, turned: boolean, reverse: boolean, missing: boolean) => {
    const entries = [
      wing("wing/a", "L", moved ? 4 : 0, turned), wing("wing", "a/L", 20, false),
      office("left", "wing/a", missing ? "absent" : "L"), office("right", "wing", "a/L"),
    ];
    const result = compiler.environment.compile({
      type: "environment", id: "campus", entries: reverse ? entries.reverse() : entries,
    });
    const errors = result.success ? [] : result.errors.map(({ kind, segments, reason }) => ({ kind, segments, reason }));
    assert.equal(result.success, !missing, JSON.stringify(errors));
    assert.deepEqual(errors, missing ? [{
      kind: "placement", segments: ["entries", "left", "content", "room"], reason: 'Unknown anchor ["wing/a","absent","R"]',
    }] : []);
    const place = result.value;
    assert.ok(place);
    const desks = place.placements.filter(({ path }) => path.at(-1) === "desk");
    const expected = missing ? ["campus/right/desk"] : ["campus/left/desk", "campus/right/desk"];
    assert.deepEqual(desks.map(({ id }) => id).sort(), expected);
    const displayed = sound(compiler.environment.display(place)).filter(({ placement }) => placement.endsWith("/desk"));
    assert.deepEqual(displayed.map(({ placement }) => placement).sort(), expected);
    const locate = (name: string) => place.placements.find(({ path }) => path[0] === name && path[1] === "desk");
    const right = locate("right");
    assert.ok(right);
    assert.equal(right.frame.position.x, 20.5);
    assert.equal(right.frame.position.z, 0.25);
    const surface = sound(compiler.environment.anchor({ environment: place, path: ["right", "desk", "top"] }));
    assert.equal(surface.frame.position.x, 20.5);
    assert.ok(Math.abs(surface.frame.position.y - 0.9) < 0.001);
    const left = locate("left");
    if (missing) assert.equal(left, undefined);
    else {
      assert.ok(left);
      assert.equal(left.frame.position.x, turned ? 3.5 : moved ? 4.5 : 0.5);
      assert.equal(left.frame.position.z, turned ? -0.25 : 0.25);
    }
    return {
      left: left?.frame, right: right.frame, bounds: right.bounds, top: surface.frame, errors, warnings: result.warnings,
    };
  };
  const compiler = new AutoMovieCompiler();
  try {
    const original = read(compiler, false, false, false, false);
    // A shared finish warning belongs to the first building, even as both desks keep their owners.
    const finishes = (result: typeof original) =>
      result.warnings?.filter(({ kind }) => kind === "material").map(({ segments }) => segments);
    assert.deepEqual(finishes(original), [["entries", "wing/a", "content", "finish", "roughness"]]);
    for (const [moved, turned, missing] of [
      [false, false, false], [true, false, false], [true, true, false], [true, true, true], [true, true, false],
    ] as const) {
      const fresh = new AutoMovieCompiler();
      try {
        const edited = read(compiler, moved, turned, true, missing);
        assert.deepEqual(finishes(edited), [["entries", "wing", "content", "finish", "roughness"]]);
        if (!moved) assert.deepEqual(edited.left, original.left);
        assert.deepEqual(edited.right, original.right);
        assert.deepEqual(edited.bounds, original.bounds);
        assert.deepEqual(edited.top, original.top);
        assert.deepEqual(edited, read(fresh, moved, turned, true, missing));
      } finally {
        fresh.close();
      }
    }
    assert.deepEqual(read(compiler, false, false, false, false), original);
  } finally {
    compiler.close();
  }
});

test("one door on two floors has two separate hinges", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const model = AutoMovieArchetypePart.use(AutoMovieArchetypeDoor.part({ hinge: "right", hardware: "lever" }));
    const opening = (hinge: number): IAutoMovieEnvironmentOpening => ({
      id: "door", kind: "door", wall: { from: "work", to: "hall" },
      fill: { type: "model", model, aperture: "aperture", joints: ["hinge"], values: { hinge } },
    });
    let initial: { lower: IAutoMovieRigidTransform; upper: IAutoMovieRigidTransform } | undefined;
    for (const angle of [0, 60, 0]) {
      const environment = sound(compiler.environment.compile(floorPlan([
        room("ground", [opening(angle)]), room("upper", [opening(0)]),
      ])));
      const doors = ["ground", "upper"].map((floor) =>
        sound(compiler.environment.fixture({ environment, path: ["house", floor, "door"] })));
      assert.notEqual(doors[0]!.entryId, doors[1]!.entryId);
      for (const door of doors) assert.equal(door.jointIds.length, 1);
      const heights = doors.map((door) => environment.placements.find(({ id }) => id === door.entryId)!.frame.position.y);
      // Clear height and the two slabs between storeys.
      assert.ok(Math.abs(heights[1]! - heights[0]! - 3.4) <= 0.001, JSON.stringify(heights));
      const leaves = ["ground", "upper"].map((floor) =>
        sound(compiler.environment.anchor({ environment, path: ["house", floor, "door", "knockPanel"] })).frame);
      const [lower, upper] = leaves;
      assert.ok(lower && upper);
      const a = lower.rotation;
      const b = upper.rotation;
      const dot = Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w);
      assert.ok(Math.abs(2 * Math.acos(Math.min(1, dot)) * 180 / Math.PI - angle) <= 0.001);
      const ways = sound(compiler.environment.spaceLayers(environment)).flatMap((layer) =>
        layer.connectors.map(({ id }) => id));
      assert.deepEqual(ways, angle === 0 ? [] : ["ground/door"]);
      if (initial === undefined) initial = { lower, upper };
      assert.deepEqual(upper, initial.upper);
      if (angle === 0) assert.deepEqual(lower, initial.lower);
      else assert.ok(Math.abs(lower.position.z - initial.lower.position.z) > 0.1);
    }
  } finally {
    compiler.close();
  }
});

const frame = (x: number, y = 0, z = 0) => ({ xyz: [x, y, z], xyzw: [0, 0, 0, 1] } as const);

const zero = { x: 0, y: 0, z: 0 };
const level = { ...zero, w: 1 };
const body = (id: string) => ({ type: "body", body: id } as const);
const instant = (id: string) => ({ type: "instant", id } as const);
const ref = (id: string) => ({ type: "reference", target: "part-model", id } as const);
const start = (x: number, y: number, z: number) => ({
  in: { type: "world" }, place: { position: { x, y, z }, rotation: level },
} as const);

for (const kind of ["cube layers about two axes", "wagon uncoupled and recoupled"] as const)
  test(kind, () => {
    const compiler = new AutoMovieCompiler();
    const cube = kind.startsWith("cube");
    const length = cube ? 0.3 : 4;
    const duration = 2;
    const change = duration / 2;
    const distance = length * 0.005;
    const angle = Math.PI / 360;
    // A jump in rate must not accumulate more than one pose tolerance over
    // the remaining half of this shot, even at the far end of the part.
    const speed = distance / (duration - change);
    const spin = angle / (duration - change);
    try {
      const carried = cube ? "cubie" : "wagon";
      const first = cube ? "row" : "westEngine";
      const next = cube ? "column" : "eastEngine";
      const names = [first, next, carried];
      sound(compiler.parts.replace(names.map((name) =>
        AutoMovieArchetypePart.model(name, AutoMovieArchetypePart.use(block(length, length / 2, length / 2))))));
      const coupling = (leader: string, from: string, to: string | null): IAutoMovieStagingRelation => ({
        type: "relation", id: leader + "Holds", meet: "frames", lead: 1,
        a: body(leader), b: body(carried),
        during: { type: "interval", from: instant(from), to: to ? instant(to) : null },
      });
      const move = (leader: string, before: boolean) => AutoMovieMotionTravel.go({
        id: leader + "Moves", body: leader, frame: body(leader), from: instant("shot/begin"),
        faces: "keyed", lasts: null,
        marks: [
          { at: 0, velocity: zero },
          { at: change, velocity: zero, ...(before ? cube ? { pitch: 90 } : { x: length } : {}) },
          { at: duration, velocity: zero, ...(cube ? before ? { pitch: 90 } : { roll: 90 } : { x: length }) },
        ],
      });
      const handoff = start(0, 0, 0);
      const play = sound(compiler.parts.scene({
        space: AutoMovieEnvironmentSpace.compose({ id: "workshop", places: [] }),
        bindings: [], attachments: [], seconds: duration, gravity: zero,
        bodies: names.map((id) => ({
          id, rig: ref(id),
          start: id === next ? cube
            ? { ...handoff, place: { position: zero, rotation: { ...level, x: -Math.SQRT1_2, w: Math.SQRT1_2 } } }
            : start(length, 0, 0) : handoff,
        })),
        statements: [
          { type: "group", id: "shot", statements: [
            { type: "instant", id: "begin", at: { type: "second", second: 0 } },
            { type: "instant", id: "change", at: { type: "second", second: change } },
            coupling(first, "begin", "change"), coupling(next, "change", null),
          ] },
          move(first, true), move(next, false),
        ],
        body: carried, request: { ports: [], controls: [] },
      }));
      try {
        const before = sound(play.world(carried, change, "left"));
        const after = sound(play.world(carried, change, "right"));
        const gap = (a: readonly number[], b: readonly number[]) => Math.hypot(...a.map((v, i) => v - b[i]!));
        const turn = (a: readonly number[], b: readonly number[]) =>
          2 * Math.acos(Math.min(1, Math.abs(a.reduce((sum, v, i) => sum + v * b[i]!, 0))));
        const check = (actual: number, limit: number, unit: string) =>
          assert.ok(actual <= limit, kind + " jump of " + actual + " " + unit + " exceeds " + limit);
        check(gap(before.frame.xyz, after.frame.xyz), distance, "m");
        check(turn(before.frame.xyzw, after.frame.xyzw), angle, "rad");
        check(gap(before.metresPerSecond, after.metresPerSecond), speed, "m/s");
        check(gap(before.radiansPerSecond, after.radiansPerSecond), spin, "rad/s");
        for (const [leader, at] of [[first, change / 2], [next, (change + duration) / 2]] as const) {
          const expected = sound(play.world(leader, at));
          const actual = sound(play.world(carried, at));
          check(gap(expected.frame.xyz, actual.frame.xyz), distance, "m");
          check(turn(expected.frame.xyzw, actual.frame.xyzw), angle, "rad");
          assert.ok(cube ? Math.hypot(...actual.radiansPerSecond) > spin : Math.hypot(...actual.metresPerSecond) > speed);
        }
      } finally {
        play.close();
      }
    } finally {
      compiler.close();
    }
  });

test("street in three states diverts a loaded crossing only while the gate is shut", () => {
  const cart = AutoMovieArchetypePart.model("cart", AutoMovieArchetypePart.use(block(0.6, 0.2, 0.4)));
  const load = AutoMovieArchetypePart.model("load", AutoMovieArchetypePart.use(block(0.4, 0.2, 0.3)));
  const inspect = (compiler: AutoMovieCompiler, offset: number) => {
    const gate = (id: string, width: number, shift: number) => ({
      ...passage(width), id, along: { offset: shift },
    });
    const plan = floorPlan([room("ground", [
      gate("main", 0.9, offset), gate("narrow", 0.25, 0), gate("exit", 0.8, 1.3),
    ])]);
    const layout = sound(compiler.environment.compile(plan));
    const center = (id: string) =>
      sound(compiler.environment.anchor({ environment: layout, path: ["house", "ground", id] })).frame.position;
    const main = center("main");
    const exit = center("exit");
    assert.ok(Math.abs(Math.abs(main.x) - Math.abs(offset)) < 0.001);
    const portals = sound(compiler.environment.routeGraph(layout)).portals;
    for (const [id, width] of [["main", 0.9], ["narrow", 0.25], ["exit", 0.8]] as const) {
      const ways = portals.filter((portal) => portal.id.endsWith("/" + id + "/from"));
      assert.equal(ways.length, 1);
      assert.ok(Math.abs(ways[0]!.width - width) < 0.001);
      assert.equal(ways[0]!.width >= 0.6, id !== "narrow");
    }
    // The barricade stays at the original opening when the wall is edited.
    const street: IAutoMovieEnvironmentDeclaration = {
      ...plan, axes: { gate: ["open", "closed"] }, choices: { gate: "open" },
      entries: [...plan.entries, {
        type: "place", id: "barrier", when: { axis: "gate", option: "closed" },
        content: {
          type: "mass", height: 1.2, finish: { color: "#885544" },
          outline: { type: "rectangle", x: -1.3 * Math.sign(exit.x) - 0.45, z: -0.1, width: 0.9, depth: 0.2 },
        },
      }],
    };
    const cross = (x: number, blocked: boolean, close = 0.5, reopen = 1.5) => {
      const staging: IAutoMovieStaging = {
        type: "staging", id: "crossing", gravity: zero, clearance: null,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, end: instant("end"),
        bodies: [
          { id: "street", rig: { type: "reference", target: "environment", id: plan.id }, fixed: true, start: start(0, 0, 0) },
          { id: "cart", rig: ref("cart"), start: start(x, 0.4, -1) },
          { id: "load", rig: ref("load"), start: start(x, 0.6, -1) },
        ],
        statements: [
          { type: "instant", id: "begin", at: { type: "second", second: 0 } },
          { type: "instant", id: "close", at: { type: "second", second: close } },
          { type: "instant", id: "reopen", at: { type: "second", second: reopen } },
          { type: "instant", id: "end", at: { type: "second", second: 2 } },
          { type: "set", id: "shut", occurrence: ["street"], axis: "gate", to: "closed", at: instant("close") },
          { type: "set", id: "restore", occurrence: ["street"], axis: "gate", to: "open", at: instant("reopen") },
          {
            type: "path", id: "through", during: { type: "interval", from: instant("begin"), to: instant("end") },
            pace: { type: "eased" }, course: {
              type: "points", frame: body("cart"), in: { type: "world" },
              points: [-1, 1].map((z) => ({ place: { x, y: 0.4, z } })),
              attitude: { type: "keyed", keys: [{ at: instant("begin"), rotation: level }] },
            },
          },
          {
            type: "relation", id: "loaded", meet: "frames", lead: 1,
            a: { type: "offset", from: body("cart"), by: { position: { ...zero, y: 0.2 }, rotation: level } },
            b: body("load"),
            during: { type: "interval", from: instant("begin"), to: null },
          },
        ],
      };
      sound(compiler.replace([street, cart, load, staging]));
      const result = compiler.staging.compile({ staging: staging.id });
      const findings = result.success ? [] : result.errors.map(({ kind, reason }) => [kind, reason]);
      assert.equal(result.success, !blocked, JSON.stringify(findings));
      if (blocked) {
        assert.equal(findings.length, 1);
        assert.equal(findings[0]![0], "missed");
        assert.match(findings[0]![1]!, /through.*barrier.*0\.5/);
      }
      assert.ok(result.value);
      const { motion } = result.value;
      const states = motion.environmentStates?.map(({ from, choices }) => [from, choices['["street"]']?.gate]);
      assert.ok(states);
      assert.deepEqual(states, [[0, "open"], [close, "closed"], [reopen, "open"]]);
      const reader = sound(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
      const positions = [0, 1, 2].map((second) => {
        const sample = reader.read({ second, side: "right" });
        return ["cart", "load"].map((id) => {
          const point = sample.bodies[motion.bodies.findIndex((entry) => entry.id === id)];
          assert.ok(point?.type === "present");
          assert.ok(Math.abs(point.frames[0]! - x) < 0.001);
          assert.ok(Math.abs(point.frames[1]! - (id === "cart" ? 0.4 : 0.6)) < 0.001);
          assert.ok(Math.abs(point.frames[2]! - (second - 1)) < 0.001);
          return Array.from(point.frames.slice(0, 3));
        });
      });
      return { findings, states, positions };
    };
    const before = cross(main.x, false, 1.65, 1.85);
    const during = cross(main.x, true);
    const after = cross(main.x, false, 0.15, 0.35);
    assert.deepEqual(before.positions, during.positions);
    assert.deepEqual(after.positions, during.positions);
    const route = (gate: string) => {
      const environment = sound(compiler.environment.compile({ ...street, choices: { gate } }));
      const plan = compiler.environment.route({
        environment, spacing: 0.2, most: 20_000,
        from: { position: { x: main.x, y: 0, z: -1 } },
        to: { position: { x: main.x, y: 0, z: 1 } },
        body: {
          shapes: [
            { id: "cart", kind: "box", material: "wood", halfExtents: { x: 0.3, y: 0.1, z: 0.2 },
              transform: { position: { ...zero, y: 0.4 }, rotation: level } },
            { id: "load", kind: "box", material: "wood", halfExtents: { x: 0.2, y: 0.1, z: 0.15 },
              transform: { position: { ...zero, y: 0.6 }, rotation: level } },
          ],
          contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0, 90, 180, 270] },
          slope: 0, step: 0, gap: 0.2,
        },
      });
      if (!plan.success) assert.fail(JSON.stringify({ gate, offset, errors: plan.errors }));
      const way = plan.value;
      const crossing = way.pieces.find(({ from, to }) => from.position.z < 0 && to.position.z >= 0);
      assert.ok(crossing, JSON.stringify(way));
      // A straight segment crosses the dividing wall at z = 0. Neither cart orientation fits the narrow gate.
      assert.equal(crossing.turn, 0);
      const a = crossing.from.position;
      const b = crossing.to.position;
      const x = a.x + (b.x - a.x) * -a.z / (b.z - a.z);
      if (gate === "closed") {
        assert.ok(Math.abs(x - exit.x) <= 0.2, JSON.stringify({ x, exit, way }));
        assert.ok(way.length > 4);
      } else {
        assert.ok(Math.abs(x - main.x) < 0.001);
        assert.ok(Math.abs(way.length - 2) < 0.001);
      }
      return way;
    };
    const routes = during.states.map(([, gate]) => {
      assert.ok(typeof gate === "string");
      return route(gate);
    });
    assert.deepEqual(routes[0], routes[2]);
    return { before, main: during, after, routes, exit: cross(exit.x, false) };
  };
  const compiler = new AutoMovieCompiler();
  try {
    const initial = inspect(compiler, -1.3);
    for (const offset of [-1, -1.3]) {
      const fresh = new AutoMovieCompiler();
      try {
        const current = inspect(compiler, offset);
        assert.deepEqual(current, inspect(fresh, offset));
        assert.deepEqual(current.exit, initial.exit);
        if (offset === -1.3) assert.deepEqual(current, initial);
        else assert.ok(Math.abs(current.main.positions[1]![1]![0]! - initial.main.positions[1]![1]![0]!) > 0.29);
      } finally {
        fresh.close();
      }
    }
  } finally {
    compiler.close();
  }
});

test("a cave with a hut has a hollow beneath a separately reachable roof", () => {
  let query = "compile";
  const compiler = new AutoMovieCompiler();
  try {
    const finish = { color: "#777777" };
    const hut = floorPlan([room("ground", [passage(1)])]);
    for (const height of [6, 7, 6]) {
      query = "compile";
      const environment = sound(compiler.environment.compile({
        ...hut, entries: [...hut.entries, {
          type: "place", id: "vault", content: {
            type: "enclosed", extrude: {
              outline: { type: "rectangle", x: -3, z: -5, width: 6, depth: 10 },
              base: 0, height: 4, floor: finish, wall: finish,
            },
          },
        }, {
          type: "place", id: "rock", place: { offset: { x: 0, y: -1, z: 0 } },
          content: {
            type: "mass", finish, height, hollows: [["vault"]],
            outline: { type: "rectangle", x: -4, z: -6, width: 8, depth: 12 },
          },
        }, {
          type: "place", id: "roof", place: { offset: { x: -4, y: height - 1, z: -6 } },
          content: {
            type: "terrain", width: 8, depth: 12, tolerance: 0.01, finish,
            relief: { type: "plane", height: 0 }, hollows: [["vault"]],
          },
        }],
      }));
      query = "ground";
      const ground = (spaceId: string, below: number) =>
        sound(compiler.environment.ground({ environment, spaceId, x: 0, z: 1, below }))?.height;
      assert.equal(ground("plan/rock", 1), 0);
      assert.equal(ground("plan/roof", 1), 0);
      assert.equal(ground("plan/roof", 8), height - 1);
      query = "collisionWithin";
      const rock = (y: number) => sound(compiler.environment.collisionWithin({
        environment, bound: { min: { x: -0.1, y, z: 0.9 }, max: { x: 0.1, y: y + 0.1, z: 1.1 } },
      })).some(({ entryId }) => entryId === "plan/rock/facade");
      assert.equal(rock(1), false);
      assert.equal(rock(4.5), true);
    }
  } catch (cause) {
    throw new Error("Cave and roof query failed at " + query, { cause });
  } finally {
    compiler.close();
  }
});

// A person carries a parcel across a threshold. The path is expressed in the
// carrier frame, including when the floor turns or accelerates under the person.
const settings = [
  { name: "moving carriage", support: "coach", height: 1, travel: 6 },
  { name: "cave with a hut", support: "rock", height: 0, roof: "vault" },
  { name: "treehouse", support: "trunk", height: 4 },
  { name: "refrigerator interior", support: "cabinet", height: 0.2, roof: "insulation" },
  { name: "street in three states", support: "pavement", height: 0, street: true },
  { name: "rolling ship", support: "deck", height: 0, roll: 12 },
  { name: "corridor in free fall", support: "cabin", height: 24, falling: true },
] as const;

for (const setting of settings) test(setting.name, () => {
  const compiler = new AutoMovieCompiler();
  try {
    const { height, support } = setting;
    const length = 2;
    const duration = 2;
    const moving = "travel" in setting || "roll" in setting || "falling" in setting;
    const base = AutoMovieArchetypePart.model(support, AutoMovieArchetypePart.use(block(4, 0.2, 8)));
    const parcel = AutoMovieArchetypePart.model("parcel", AutoMovieArchetypePart.use(block(0.1, 0.1, 0.1)));
    const person = sound(compiler.model.product({
      type: "human", id: "porter", ...AutoMovieHumanParameters.fromRecord({
        sex: "female", massKg: 62, measures: { stature: 1629.4 },
      }),
    }, { type: "rig" }));
    sound(compiler.parts.replace([base, parcel]));
    for (const width of ("street" in setting ? [1, 1.4, 2] : [1, 1.4])) {
      const plan = floorPlan([room("ground", [passage(width)])]);
      const environment = sound(compiler.environment.compile(plan));
      const layer = sound(compiler.environment.spaceLayers(environment))[0]!;
      const cut = layer.openings.find(({ id }) => id === "ground/way")!.profile!.outline;
      const xs = cut.map(({ x }) => x);
      assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - width) <= 0.001);
      assert.deepEqual(layer.connectors.map(({ spaces }) => spaces), [["ground/work", "ground/hall"]]);
      const inside = AutoMovieEnvironmentSpace.compose({
        id: "inside", layout: plan,
        places: "roof" in setting ? [{
          name: setting.roof, frame: frame(0, 4), use: AutoMovieArchetypePart.use(block(6, 0.4, 10)),
        }] : [],
      });
      const space = AutoMovieEnvironmentSpace.compose({
        id: "set",
        places: [
          { name: support, frame: frame(0, height - 0.1), use: AutoMovieArchetypePart.use(ref(support)) },
          ...(setting.name === "treehouse" ? [{
            name: "tree", frame: frame(1.6, height / 2), use: AutoMovieArchetypePart.use(block(0.4, height, 0.4)),
          }] : []),
        ],
        children: [{ name: "rooms", frame: frame(0, height), space: inside, ...(moving && { ride: { part: [support] } }) }],
      });
      const floor: IAutoMovieStagingBody = {
        id: support, rig: ref(support), fixed: !moving, replaces: { path: [support], iterations: [] },
      };
      const hand = { ...body("porter"), frame: "rightPalm" };
      const crossing: IAutoMovieStagingGroup = {
        type: "group", id: "cross", statements: [
          { type: "instant", id: "begin", at: { type: "second", second: 0 } },
          { type: "instant", id: "end", at: { type: "second", second: duration } },
          {
            type: "path", id: "through", during: { type: "interval", from: instant("begin"), to: instant("end") },
            pace: { type: "eased" },
            course: {
              type: "points", frame: body("porter"), in: body(support),
              points: [-1, 1].map((sign) => ({ place: { x: 0, y: 1, z: sign * length / 2 } })),
              attitude: { type: "keyed", keys: [{ at: instant("begin"), rotation: level }] },
            },
          },
          {
            type: "relation", id: "carry", a: hand, b: body("parcel"), lead: 1, meet: "frames",
            during: { type: "interval", from: instant("begin"), to: null },
          },
        ],
      };
      const last = "travel" in setting ? { x: setting.travel }
        : "roll" in setting ? { roll: setting.roll }
        : "falling" in setting ? { y: -9.81 * duration ** 2 / 2, velocity: { ...zero, y: -9.81 * duration } } : {};
      const result = compiler.parts.scene({
        space, bindings: [], attachments: [], seconds: duration,
        bodies: [
          floor,
          { id: "porter", rig: person, start: { in: body(support), place: { position: { x: 0, y: 1, z: -length / 2 }, rotation: level } } },
          { id: "parcel", rig: ref("parcel"), start: { in: hand, place: { position: zero, rotation: level } } },
        ],
        statements: [crossing, ...(moving ? [AutoMovieMotionTravel.go({
          id: "move", body: support, frame: body(support), from: instant("cross/begin"), lasts: null,
          faces: "keyed", marks: [{ at: 0, velocity: zero }, { at: duration, ...last }],
        })] : [])],
        body: "parcel", request: { ports: [], controls: [] },
      });
      const play = sound(result);
      try {
        for (const second of [0, duration / 2, duration]) {
          const floorAt = sound(play.world(support, second));
          const personAt = sound(play.world("porter", second));
          const parcelAt = sound(play.world("parcel", second));
          const local = personAt.frame.xyz[2] - floorAt.frame.xyz[2];
          assert.ok(Math.abs(local - (second / duration - 0.5) * length) <= 0.001, JSON.stringify(personAt));
          assert.ok(Math.abs(parcelAt.frame.xyz[2] - personAt.frame.xyz[2]) < 0.5);
        }
        const end = sound(play.world(support, duration)).frame;
        if ("travel" in setting) assert.ok(Math.abs(end.xyz[0] - setting.travel) <= 0.001);
        if ("roll" in setting) assert.ok(Math.abs(2 * Math.asin(end.xyzw[2]) * 180 / Math.PI - setting.roll) <= 0.5);
        if ("falling" in setting) assert.ok(Math.abs(end.xyz[1] - (height - 0.1 - 9.81 * duration ** 2 / 2)) <= 0.001);
      } finally {
        play.close();
      }
    }
  } finally {
    compiler.close();
  }
});

test("20 and 40 cells share one supplied definition and retain distinct placements", () => {
  const roomWithBed = (width: number) => AutoMovieEnvironmentSpace.compose({
      id: "cell", places: [{
        name: "bed", frame: frame(0, 0.25),
        use: AutoMovieArchetypePart.use(block(width, 0.5, 2)),
      }],
    });
  const cost = (count: number, different: boolean) => {
    let assemblies = 0;
    const compiler = new AutoMovieCompiler({ observe({ type, name }) {
      if (type === "execute" && name === "partModel.assembleUse") ++assemblies;
    } });
    try {
      const cell = roomWithBed(0.8);
      const space = AutoMovieEnvironmentSpace.compose({
        id: "wing", places: [],
        children: Array.from({ length: count }, (_, i) => ({
          name: "cell" + i, frame: frame(i * 3), space: different && i === 0 ? roomWithBed(1) : cell,
        })),
      });
      const declare = () => sound(compiler.environment.compile({ type: "environment", id: "ward", entries: [], space }));
      const { placements } = declare();
      assert.equal(placements.length, count);
      // Each published occurrence has its own path and key. Count preparation
      // at the compiler, independently of the number of published snapshots.
      const byPath = new Map(placements.map((one) => [one.path.join("/"), one]));
      for (let i = 0; i < count; ++i) {
        const one = byPath.get("cell" + i + "/bed");
        assert.equal(one?.frame.position.x, i * 3);
        assert.ok(one?.bounds);
        const width = one.bounds.max.x - one.bounds.min.x;
        assert.ok(Math.abs(width - (different && i === 0 ? 1 : 0.8)) <= 0.001);
      }
      const cold = assemblies;
      assert.deepEqual(declare().placements, placements);
      assert.equal(assemblies, cold);
      return cold;
    } finally {
      compiler.close();
    }
  };
  for (const count of [20, 40]) {
    assert.equal(cost(count, false), 1);
    assert.equal(cost(count, true), 2);
  }
});
