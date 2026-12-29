import { AutoMovieArchetypeDoor, AutoMovieArchetypePart, AutoMovieArchetypeTable } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieEnvironmentOpening, AutoMovieEnvironmentRoom, AutoMovieEnvironmentSpace } from "@automovie/environments";
import { AutoMovieHumanParameters } from "@automovie/human";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentOpening,
  IAutoMovieError,
  IAutoMoviePart,
  IAutoMovieResult,
  IAutoMovieStagingBody,
  IAutoMovieStagingGroup,
  IAutoMovieStagingRelation,
} from "@automovie/interface";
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
      content: {
        type: "building", levels, wallThickness: 0.2, slabThickness: 0.2,
        finish: { color: "#cbc1ab", metallic: 0, roughness: 0.7 },
      },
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
        room: { type: "room", room: "house/ground/work" },
        pieces: [
          { id: "counter", model: counter, relation: { type: "at", at: { x, z: 0 } } },
          { id: "board", model: board, relation: { type: "on", piece: "counter", site: "top" } },
        ],
      });
      const place = sound(compiler.environment.compile({
        ...plan, entries: [...plan.entries, { id: "kitchen", type: "place", content: furnishing }],
      }));
      const at = place.placements.find(({ path }) => path.join("/") === "kitchen/board")!.frame.position;
      assert.ok(Math.abs(at.x - x) <= 0.001, JSON.stringify(at));
      assert.ok(Math.abs(at.y - 0.91) <= 0.0001, JSON.stringify(at));
    }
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
