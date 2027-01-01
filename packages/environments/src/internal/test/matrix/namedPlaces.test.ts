import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
  IAutoMoviePartModel,
  IAutoMoviePartSpace,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingKeys,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieEnvironmentCourt,
  AutoMovieEnvironmentNetwork,
  AutoMovieEnvironmentSpine,
  AutoMovieEnvironmentStack,
  AutoMovieEnvironmentStations,
} from "../../../index";
import { createWorkCounter } from "../place-changes/createWorkCounter";
import { plainBox } from "../place-changes/plainBox";
import { readPlace } from "../place-changes/readPlace";

const finish = { color: "#707880" };
const at = (x = 0, y = 0, z = 0) => ({ xyz: [x, y, z], xyzw: [0, 0, 0, 1] }) as const;
const sideways = [0, 0, Math.SQRT1_2, Math.SQRT1_2] as const;
const marker: IAutoMoviePartSpace = {
  type: "space", id: "unit",
  places: [{ name: "lamp", frame: at(0, 0.5), use: { part: plainBox([0.2, 0.2, 0.2]) } }],
};

function chamber(id: string, base: number, width = 4, depth = 10): IAutoMovieEnvironmentEntry {
  return {
    type: "place", id,
    content: {
      type: "enclosed",
      extrude: {
        outline: { type: "rectangle", x: -width / 2, z: -2, width, depth },
        base, height: 2.5, floor: finish, ceiling: finish, wall: finish,
      },
      air: { medium: null, covered: true },
    },
  };
}

function spine(space: IAutoMoviePartSpace): IAutoMoviePartSpace {
  return AutoMovieEnvironmentSpine.compose({
    id: "line", cells: { name: "bay", keys: ["front", "rear"], space },
    course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 6 }] }, spacing: 3,
  });
}

function focus(host?: IAutoMovieEnvironmentDeclaration): IAutoMoviePartSpace {
  return AutoMovieEnvironmentStations.around({
    id: "bridge", host, room: { type: "size", width: 6, depth: 6 },
    focus: { id: "console", model: plainBox([1, 0.8, 1]), relation: { type: "at", at: { x: 0, z: 0 } } },
    stations: { id: "seat", model: plainBox([0.3, 0.4, 0.3]), relation: { keys: ["a", "b"], gap: 0.5 } },
    sites: { use: { x: 0, y: 0.3, z: 0 } },
  });
}

function stack(upper: IAutoMoviePartSpace): IAutoMoviePartSpace {
  return AutoMovieEnvironmentStack.compose({
    id: "tower", height: 3,
    cells: { name: "floor", keys: ["lower", "upper"], space: marker, byKey: { upper: { space: upper } } },
    links: [{ id: "lift", from: ["floor", "lower", "lamp"], to: ["floor", "upper", "lamp"] }],
  });
}

function network(east: IAutoMoviePartSpace, folded = false): IAutoMoviePartSpace {
  return AutoMovieEnvironmentNetwork.compose({
    id: "junction",
    nodes: [
      { name: "west", frame: at(-3), space: marker },
      { name: "east", frame: folded ? { xyz: [3, 0, 0], xyzw: sideways } : at(3), space: east },
      { name: "north", frame: at(0, 0, 4), space: marker },
    ],
    links: [
      { id: "direct", from: ["west", "lamp"], to: ["east", "lamp"] },
      { id: "out", from: ["west", "lamp"], to: ["north", "lamp"] },
      { id: "back", from: ["north", "lamp"], to: ["east", "lamp"] },
    ],
  });
}

function water(id: string, height: number): IAutoMovieEnvironmentEntry {
  return {
    type: "place", id, place: { offset: { x: -8, y: 0, z: -8 } },
    content: {
      type: "terrain", width: 16, depth: 16, tolerance: 0.01, finish,
      relief: { type: "plane", height },
      water: [{
        id: "pool", height, depth: 6, finish, grade: { cut: 1, fill: 1 },
        outline: { type: "rectangle", x: 2, z: 2, width: 12, depth: 12 },
      }],
    },
  };
}

function checkWater(owner: AutoMovieCompiler, environment: IAutoMovieCompiledEnvironment, level: number): void {
  const draw = owner.environment.display(environment);
  assert.ok(draw.success);
  const surfaces = draw.value.flatMap(({ model }) => model.parts.filter(({ id }) => id === "water/pool"));
  assert.equal(surfaces.length, 1);
  const { geometry } = surfaces[0]!;
  assert.ok(geometry.type === "mesh");
  const points = geometry.mesh.positions;
  assert.ok(points.length >= 9);
  for (let i = 1; i < points.length; i += 3) assert.equal(points[i], level);
}

function compile(owner: AutoMovieCompiler, space: IAutoMoviePartSpace, entries: IAutoMovieEnvironmentEntry[] = []) {
  const result = readPlace(owner, { type: "environment", id: "site", space, entries });
  assert.deepEqual(result.errors, []);
  assert.ok(result.environment);
  return result.environment;
}

function floor(owner: AutoMovieCompiler, environment: IAutoMovieCompiledEnvironment, name: string) {
  const room = environment.spaces.find(({ path }) => path.at(-1) === name);
  assert.ok(room, JSON.stringify(environment.spaces));
  const faces = owner.environment.roomFaces({ environment, spaceId: room.id });
  assert.ok(faces.success);
  const face = faces.value.find(({ kind }) => kind === "floor");
  assert.ok(face);
  return face;
}

for (const [family, name, space] of [
  ["spine", "mine gallery", spine(marker)],
  ["stack", "two mine levels", stack(marker)],
] as const) {
  test("hollow " + family + " keeps rock between and outside the floors of " + name, () => {
    const counted = createWorkCounter();
    const owner = counted.compiler;
    const levels = family === "stack" ? ["low", "high"] : ["low"];
    const read = (compiler: AutoMovieCompiler, cut: boolean) => {
      const environment = compile(compiler, space, [
        ...levels.map((id, i) => chamber(id, 3 * i)),
        {
          type: "place", id: "rock", place: { offset: { x: 0, y: -1, z: 0 } },
          content: {
            type: "mass", height: 8, finish,
            outline: { type: "rectangle", x: -3, z: -3, width: 6, depth: 12 },
            hollows: cut ? levels.map((id) => [id] as const) : [],
          },
        },
      ]);
      const world = compiler.environment.collisionWorld(environment);
      assert.ok(world.success);
      const rock = environment.placements.find(({ path }) => path[0] === "rock");
      assert.ok(rock);
      const pieces = world.value.anchored.filter(({ entryId }) => entryId === rock.id);
      const solid = (x: number, y: number, z: number) => pieces.some(({ bounds: { min, max } }) =>
        min.x < x && x < max.x && min.y < y && y < max.y && min.z < z && z < max.z);
      const lamps = environment.placements.filter(({ path }) => path.at(-1) === "lamp");
      assert.equal(lamps.length, 2);
      for (const [i, { frame: { position } }] of lamps.entries()) {
        const level = family === "stack" ? i : 0;
        const y = floor(compiler, environment, levels[level]!).outline[0]!.y;
        assert.equal(y, 3 * level);
        assert.deepEqual(position, { x: 0, y: y + 0.5, z: family === "stack" ? 0 : 3 * i });
        assert.equal(solid(position.x, position.y, position.z), !cut);
        assert.ok(solid(2.5, position.y, position.z));
        assert.ok(solid(0, y + 2.75, position.z));
      }
      return pieces.map(({ bounds }) => bounds);
    };
    const original = read(owner, true);
    const baseLayouts = counted.take("environment.")["environment.layout"] ?? 0;
    assert.ok(baseLayouts <= 1);
    const filled = read(owner, false);
    const filledLayouts = counted.take("environment.")["environment.layout"] ?? 0;
    assert.ok(filledLayouts <= 1);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(filled, read(fresh, false));
    assert.deepEqual(read(owner, true), original);
    assert.equal(counted.take("environment.")["environment.layout"] ?? 0, 0);
    let controlLayouts = 0;
    for (let i = 0; i < 2; ++i) {
      const control = createWorkCounter();
      read(control.compiler, false);
      controlLayouts += control.take("environment.")["environment.layout"] ?? 0;
      control.compiler.close();
    }
    assert.ok(controlLayouts > Math.max(1, filledLayouts), "repeated separate compiles exceed the one-layout bound");
    owner.close();
  });
}

test("flooded focus keeps an undersea base inside a chamber below the surface", () => {
  using owner = new AutoMovieCompiler();
  const environment = compile(owner, focus(), [chamber("base", -0.5, 8, 6), water("sea", 3)]);
  checkWater(owner, environment, 3);
  const base = floor(owner, environment, "base");
  assert.equal(base.outline[0]!.y, -0.5);
  const crew = environment.placements.filter(({ path }) => path[0] === "bridge");
  assert.equal(crew.length, 3);
  for (const { frame: { position: p } } of crew)
    assert.ok(-4 < p.x && p.x < 4 && -2 < p.z && p.z < 4 && -0.5 < p.y && p.y < 2);
});

test("flooded network keeps both ways through the sewer below the waterline", () => {
  using owner = new AutoMovieCompiler();
  const environment = compile(owner, network(marker), [water("sewer", 1)]);
  checkWater(owner, environment, 1);
  const routes = owner.environment.routeGraph(environment);
  assert.ok(routes.success);
  assert.deepEqual(routes.value.links.map(({ length }) => length).sort(), [5, 5, 5, 5, 6, 6]);
  for (const { sections } of routes.value.links) {
    assert.ok(sections.length > 0);
    for (const { points } of sections) {
      assert.ok(points.length >= 2);
      for (const p of points) assert.ok(Math.abs(p.x) < 6 && Math.abs(p.z) < 6 && p.y < 1);
    }
  }
});

const sidewaysRoom: IAutoMovieEnvironmentDeclaration = {
  type: "environment", id: "room", entries: [chamber("cabin", 0)],
};

test("turned focus puts the room on its side with its stations", () => {
  using owner = new AutoMovieCompiler();
  const room = focus(sidewaysRoom);
  const upright = compile(owner, room);
  const turned = compile(owner, {
    type: "space", id: "set", places: [],
    children: [{ name: "side", space: room, frame: { xyz: [2, 0, 0], xyzw: sideways } }],
  });
  const face = floor(owner, turned, "cabin");
  assert.ok(nclose(face.normal.x, -1, 1e-9));
  for (const p of face.outline) assert.ok(nclose(p.x, 2, 1e-9));
  const seats = upright.placements.filter(({ path }) => path.includes("seat"));
  assert.equal(seats.length, 2);
  for (const seat of seats) {
    const next = turned.placements.find(({ path }) => path.at(-1) === seat.path.at(-1));
    assert.ok(next);
    const { x, y, z } = seat.frame.position;
    const p = next.frame.position;
    assert.ok(nclose(p.x, 2 - y, 1e-9) && nclose(p.y, x, 1e-9) && nclose(p.z, z, 1e-9));
  }
});

test("turned network folds only one end of a street up the wall", () => {
  using owner = new AutoMovieCompiler();
  const east = { ...marker, layout: sidewaysRoom };
  for (const folded of [false, true, false]) {
    const environment = compile(owner, network(east, folded));
    const face = floor(owner, environment, "cabin");
    assert.ok(nclose(face.normal.x, folded ? -1 : 0, 1e-9));
    assert.ok(nclose(face.normal.y, folded ? 0 : 1, 1e-9));
    const routes = owner.environment.routeGraph(environment);
    assert.ok(routes.success);
    const direct = routes.value.links.filter(({ connectorId }) => connectorId === "direct");
    assert.equal(direct.length, 2);
    for (const { length } of direct) assert.ok(nclose(length, folded ? Math.sqrt(30.5) : 6, 1e-9));
    assert.deepEqual(routes.value.links.filter(({ connectorId }) => connectorId === "out").map(({ length }) => length), [5, 5]);
  }
});

function ring(): IAutoMoviePartSpace {
  return AutoMovieEnvironmentSpine.compose({
    id: "ring",
    cells: { name: "sector", keys: ["bottom", "right", "top", "left"], space: marker },
    spacing: 4,
    course: {
      join: "straight", closed: true, up: { x: 0, y: 1, z: 0 },
      points: [
        { x: -2, y: -2, z: 0 }, { x: 2, y: -2, z: 0 },
        { x: 2, y: 2, z: 0 }, { x: -2, y: 2, z: 0 },
      ],
    },
  });
}

test("turned spine carries local up round the rim of a rotating ring", () => {
  using owner = new AutoMovieCompiler();
  const environment = compile(owner, ring());
  const lamps = environment.placements;
  assert.deepEqual(lamps.map(({ path }) => path[1]), ["bottom", "right", "top", "left"]);
  for (const [i, lamp] of lamps.entries()) {
    const { x, y, z } = lamp.frame.position;
    const [a, b] = [[-2, -1.5], [1.5, -2], [2, 1.5], [-1.5, 2]][i]!;
    assert.ok(nclose(x, a!, 1e-9) && nclose(y, b!, 1e-9) && nclose(z, 0, 1e-9), JSON.stringify(lamp.frame));
  }
});

type Travel = "rail" | "wheels" | "heel" | "spin";

function carrier(travel: Travel): IAutoMoviePartModel {
  const xyzw = travel === "wheels"
    ? [0, 0, -Math.SQRT1_2, Math.SQRT1_2] as const
    : [Math.SQRT1_2, 0, 0, Math.SQRT1_2] as const;
  const bearing = { frame: { xyz: [0, 0, 0], xyzw }, accepts: "both" } as const;
  return {
    type: "part-model", id: "carrier",
    root: {
      part: {
        type: "assembly", base: "base",
        uses: {
          base: { part: { ...plainBox([1, 0.2, 1]), ports: { bearing } } },
          deck: { part: {
            ...plainBox([2, 0.2, 2]),
            ports: { bearing, support: { frame: at(0, 0.5), accepts: "both" } },
          } },
        },
        joins: {
          drive: {
            type: travel === "rail" || travel === "wheels" ? "slide" : "hinge",
            from: { use: "base", name: "bearing" }, to: { use: "deck", name: "bearing" }, range: [0, 90],
          },
        },
        ports: { support: { use: "deck", name: "support" } },
        controls: { drive: { joint: "drive" } },
      },
    },
  };
}

function mount(space: IAutoMoviePartSpace): IAutoMoviePartSpace {
  return {
    type: "space", id: "vehicle",
    places: [{
      name: "base", frame: at(),
      use: { part: { type: "reference", target: "part-model", id: "carrier" } },
    }],
    children: [{ name: "aboard", space, place: { on: ["base", "support"] }, ride: { part: ["base"], port: "support" } }],
  };
}

const tolerance = { distance: 0.0001, angle: 0.1, time: 0.001 };
const vehicleBody: IAutoMovieStagingBody = {
  id: "vehicle", fixed: true, replaces: { path: ["base"], iterations: [] },
  rig: { type: "reference", target: "part-model", id: "carrier" },
};

function drive(end: number): IAutoMovieStagingKeys {
  return {
    type: "keys", id: "move", body: vehicleBody.id, pace: { type: "keyed" },
    keys: [
      { at: { type: "instant", id: "begin" }, values: [{ of: "drive", value: 0, rate: 0 }] },
      { at: { type: "instant", id: "arrive" }, values: [{ of: "drive", value: end, rate: 0 }] },
    ],
  };
}

function journey(end: number): IAutoMovieStaging["statements"] {
  return [
    { type: "instant", id: "begin", at: { type: "second", second: 0 } },
    { type: "instant", id: "arrive", at: { type: "second", second: 2 } },
    drive(end),
  ];
}

function playRide(owner: AutoMovieCompiler, space: IAutoMoviePartSpace, travel: Travel): void {
  const end = travel === "spin" ? 90 : travel === "heel" ? 10 : 4;
  const staged = owner.parts.scene({
    space, tolerance, seconds: 2, bindings: [], attachments: [],
    bodies: [vehicleBody],
    body: "vehicle", request: { ports: ["support"], controls: ["drive"] },
    statements: [{ type: "group", id: "travel", statements: journey(end) }],
  });
  assert.ok(staged.success, JSON.stringify(!staged.success && staged.errors));
  const play = staged.value;
  try {
    for (const second of [2, 0, 1, 2]) {
      const sample = play.sample(second);
      const place = play.world("aboard", second);
      assert.ok(sample.success && place.success);
      assert.ok(nclose(sample.value.values.drive!, end * second / 2, 1e-6));
      assert.equal(place.value.support, "vehicle");
      const { xyz, xyzw } = place.value.frame;
      const port = sample.value.ports.support!;
      for (const i of xyz.keys()) assert.ok(nclose(xyz[i]!, port.xyz[i]!, 1e-6));
      if (travel === "rail" || travel === "wheels") {
        assert.ok(nclose(xyz[travel === "rail" ? 2 : 0], 2 * second, 1e-6));
        assert.ok(nclose(xyz[1], 0.5, 1e-6));
      } else {
        assert.ok(nclose(xyzw[2], port.xyzw[2], 1e-6));
        if (second === 2) {
          const sine = travel === "spin" ? Math.SQRT1_2 : 0.08715574274765817;
          assert.ok(nclose(xyzw[2], sine, 1e-6));
          assert.ok(xyz[0] < 0);
        }
      }
    }
  } finally {
    play.close();
  }
}

for (const [name, travel, space, count] of [
  ["carried spine moves a train through a tunnel", "rail", spine(marker), 2],
  ["carried focus heels a ship's bridge", "heel", focus(), 3],
  ["carried stack rolls a lift tower on wheels", "wheels", stack(marker), 2],
  ["carried turned spine rotates the ring on its support", "spin", ring(), 4],
] as const) {
  test(name, () => {
    using owner = new AutoMovieCompiler();
    assert.ok(owner.parts.replace([carrier(travel)]).success);
    const vehicle = mount(space);
    const environment = compile(owner, vehicle, travel === "rail" ? [chamber("tunnel", 0)] : []);
    const members = environment.placements.filter(({ path }) => path[0] === "aboard");
    assert.equal(members.length, count);
    if (travel === "rail") {
      const tunnel = floor(owner, environment, "tunnel");
      const start = Math.min(...tunnel.outline.map(({ z }) => z));
      const end = Math.max(...tunnel.outline.map(({ z }) => z));
      for (const [index, { frame: { position } }] of members.entries()) {
        assert.ok(nclose(position.z, index * 3, 1e-9));
        assert.ok(start < position.z && position.z + 4 < end);
      }
    }
    if (travel === "wheels")
      for (const [i, { frame }] of members.entries()) assert.ok(nclose(frame.position.y, 1 + 3 * i, 1e-9));
    playRide(owner, vehicle, travel);
  });
}

type Change = "curtain" | "water" | "spire" | "barricade" | "screen" | "shutter";

function changingPlace(change: Change, state: string): IAutoMoviePartSpace {
  const panel: IAutoMovieEnvironmentEntry = change === "water" ? water(change, 1) : {
    type: "place", id: change, place: { offset: { x: 0, y: 1, z: 1.5 } },
    content: { type: "object", model: { part: plainBox([2, 2, 0.1]) } },
  };
  const layout: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "set", axes: { phase: ["before", "after"] }, choices: { phase: state },
    entries: [{ ...panel, when: { axis: "phase", option: "after" } }],
  };
  const unit = { ...marker, layout };
  switch (change) {
    case "screen": return mount(focus(layout));
    case "curtain": return {
      type: "space", id: "theatre", places: [],
      children: [{ name: "stage", frame: at(), space: focus(layout) }],
    };
    case "water": return AutoMovieEnvironmentCourt.compose({
      id: "house", radius: 4, middle: { name: "yard", frame: at(), space: unit },
      cells: { name: "room", keys: ["north", "south", "east", "west"], space: marker },
    });
    case "spire": return stack(unit);
    case "barricade": return network(unit);
    case "shutter": return network(unit, true);
  }
}

function schedule(change: Change, path: readonly string[]): IAutoMovieStaging {
  const occurrence = ["place", ...path] as const;
  const start = {
    in: { type: "world" },
    place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  } as const;
  return {
    type: "staging", id: "transition", tolerance, gravity: { x: 0, y: -9.81, z: 0 }, clearance: null,
    bodies: [{
      id: "place", fixed: true, rig: { type: "reference", target: "environment", id: "site" },
      start,
    }, ...(change === "screen" ? [{ ...vehicleBody, start }] : [])],
    statements: [
      ...(change === "screen" ? journey(10) : []),
      { type: "instant", id: "cue", at: { type: "second", second: 1 } },
      { type: "instant", id: "reset", at: { type: "second", second: 2 } },
      { type: "instant", id: "stop", at: { type: "second", second: 3 } },
      { type: "set", id: change, occurrence, axis: "phase", to: "after", at: { type: "instant", id: "cue" } },
      { type: "set", id: "restore", occurrence, axis: "phase", to: "before", at: { type: "instant", id: "reset" } },
    ],
    end: { type: "instant", id: "stop" },
  };
}

for (const [title, change, path, count] of [
  ["changing focus raises the curtain on a theatre set", "curtain", ["stage"], 3],
  ["changing court admits water to a flooding house", "water", ["yard"], 5],
  ["changing stack adds the top of a church being built", "spire", ["floor", "upper"], 2],
  ["changing network adds a barricade to a market in a riot", "barricade", ["east"], 3],
  ["carried changing focus deploys a screen on the heeling bridge", "screen", ["aboard"], 4],
  ["turned changing network closes a shutter on the folded street", "shutter", ["east"], 3],
] as const) {
  test(title, () => {
    const counted = createWorkCounter();
    using owner = counted.compiler;
    const models = change === "screen" ? [carrier("heel")] : [];
    const site: IAutoMovieEnvironmentDeclaration = {
      type: "environment", id: "site", entries: [], space: changingPlace(change, "before"),
    };
    assert.ok(owner.replace([...models, site, schedule(change, path)]).success);
    const staged = owner.staging.compile({ staging: "transition" });
    assert.ok(staged.success, JSON.stringify(!staged.success && staged.errors));
    const states = staged.value.motion.environmentStates;
    assert.ok(states);
    if (change === "screen") {
      const vehicle = staged.value.motion.bodies.find(({ id }) => id === vehicleBody.id);
      assert.ok(vehicle);
      const heel = staged.value.motion.curves[vehicle.coordinates[0]!];
      assert.ok(heel);
      const angle = new Float64Array(1);
      for (const { from } of states) {
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(heel, from, "right", angle);
        assert.ok(nclose(angle[0]!, 5 * from, 1e-6), JSON.stringify({ from, angle }));
      }
    }
    const key = JSON.stringify(["place", ...path]);
    assert.deepEqual(states.map(({ from, choices }) => [from, choices[key]?.phase]),
      [[0, "before"], [1, "after"], [2, "before"]]);
    const work = () => counted.take("environment.")["environment.layout"] ?? 0;
    assert.ok(work() <= 2, "one layout for each distinct state");
    const read = (compiler: AutoMovieCompiler, index: number) => {
      const space = changingPlace(change, states[index]!.choices[key]!.phase!);
      const result = readPlace(compiler, { ...site, space });
      assert.deepEqual(result.errors, []);
      const { environment } = result;
      assert.ok(environment);
      const added = environment.placements.filter((p) => p.path.includes(change));
      assert.equal(added.length, index === 1 ? 1 : 0);
      if (index === 1) {
        assert.deepEqual(added[0]!.path.slice(0, path.length), path);
        if (change === "water") checkWater(compiler, environment, 1);
        if (change === "spire") assert.equal(added[0]!.frame.position.y, 4);
        if (change === "shutter") assert.ok(nclose(added[0]!.frame.position.x, 2, 1e-9));
      }
      const fixed = environment.placements.filter((p) => !p.path.includes(change));
      assert.equal(fixed.length, count);
      return {
        fixed: fixed.map(({ id, path, frame }) => ({ id, path, frame })),
        added: added.map(({ id, path, frame }) => ({ id, path, frame })),
        errors: result.errors, warnings: result.warnings,
      };
    };
    const before = read(owner, 0);
    assert.ok(work() <= 1);
    const after = read(owner, 1);
    assert.ok(work() <= 1);
    assert.deepEqual(after.fixed, before.fixed);
    using fresh = new AutoMovieCompiler();
    if (models.length) assert.ok(fresh.parts.replace(models).success);
    assert.deepEqual(read(fresh, 1), after);
    assert.deepEqual(read(owner, 2), before);
    assert.equal(work(), 0);
    if (change === "screen") {
      for (const state of states.slice(0, 2)) playRide(owner, changingPlace(change, state.choices[key]!.phase!), "heel");
    }
  });
}

test("changing stack keeps the valid build and restoration beside a refused state", () => {
  const site: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "site", entries: [], space: changingPlace("spire", "before"),
  };
  const stage = schedule("spire", ["floor", "upper"]);
  const read = (compiler: AutoMovieCompiler, invalid: boolean) => {
    const request: IAutoMovieStaging = invalid ? {
      ...stage,
      statements: [...stage.statements, {
        type: "set", id: "missing", occurrence: ["place", "floor", "upper"],
        axis: "phase", to: "unavailable", at: { type: "instant", id: "cue" },
      }],
    } : stage;
    assert.ok(compiler.replace([site, request]).success);
    const result = compiler.staging.compile({ staging: stage.id });
    assert.equal(result.success, !invalid);
    const errors = result.success ? [] : result.errors;
    assert.deepEqual(errors.map(({ kind, segments, value }) => [kind, segments, value]),
      invalid ? [["reference", ["statements", stage.statements.length, "to"], "unavailable"]] : []);
    assert.ok(result.value);
    return { states: result.value.motion.environmentStates, errors, warnings: result.warnings ?? [] };
  };
  using owner = new AutoMovieCompiler();
  const valid = read(owner, false);
  const refused = read(owner, true);
  assert.deepEqual(refused.states, valid.states);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(fresh, true), refused);
  assert.deepEqual(read(owner, false), valid);
});
