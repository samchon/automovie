import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type { IAutoMovieCompiledEnvironment, IAutoMovieCompilerEnvironment, IAutoMovieEnvironmentDeclaration, IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import { AutoMovieKinematicsMotionBounding, AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test, vi } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";

const rotation = { x: 0, y: 0, z: 0, w: 1 };
const rig: IAutoMovieRig = {
  type: "rig", id: "point", links: [{
    id: "root", solids: [],
    mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 1, y: 1, z: 1 }, products: { x: 0, y: 0, z: 0 } },
  }],
};
const box = (id: string, x: number, option?: string, z: number = 0): IAutoMovieEnvironmentDeclaration["entries"][number] => ({
  type: "place", id, place: { offset: { x, y: 0, z } },
  ...(option && { when: { axis: "door", option } }),
  content: { type: "mass", height: 1, finish: { color: "#556677" },
    outline: { type: "rectangle", x: -0.1, z: -0.1, width: 0.2, depth: 0.2 } },
});
const building: IAutoMovieEnvironmentDeclaration = {
  type: "environment", id: "hall", axes: { door: ["A", "B", "C"] }, choices: { door: "A" },
  entries: [
    ...Array.from({ length: 255 }, (_, i) => box("wall" + i, i + 4)),
    box("door", 0, "A"), box("door", 1, "B"), box("door", 2, "C"),
  ],
};

function scene(count: number, starts?: readonly number[]): IAutoMovieStaging {
  const statements: IAutoMovieStaging["statements"][number][] = [
    { type: "instant", id: "begin", at: { type: "second", second: 0 } },
    { type: "instant", id: "end", at: { type: "second", second: 2.25 } },
  ];
  for (let i = 1; i <= 8; ++i) {
    statements.push({ type: "instant", id: "cut" + i, at: { type: "second", second: i / 4 } },
      { type: "set", id: "set" + i, occurrence: ["hall"], axis: "door", to: i % 2 ? "B" : "C",
        at: { type: "instant", id: "cut" + i } });
  }
  const bodies: IAutoMovieStaging["bodies"][number][] = [{
    id: "hall", fixed: true, rig: { type: "reference", target: "environment", id: "hall" },
    start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation } },
  }];
  for (let i = 0; i < count; ++i) {
    const id = "walker" + i;
    const position = { x: i, y: 0.5, z: 1000 };
    // Before a delayed route there is only gravity. Arrive at its first point without a jump.
    const delay = starts ? starts[i % starts.length]! : 0;
    const initial = { ...position, y: position.y + 0.5 * 9.81 * delay * delay };
    bodies.push({ id, rig: { type: "reference", target: "rig", id: "point" },
      start: { in: { type: "world" }, place: { position: initial, rotation } } });
    statements.push({
      type: "path", id: "path" + i,
      during: { type: "interval", from: { type: "instant", id: "begin" }, to: { type: "instant", id: "end" } },
      course: { type: "points", frame: { type: "body", body: id }, in: { type: "world" },
        points: [{ place: position }, { place: { ...position } }], attitude: { type: "free" } },
      pace: { type: "even", ramp: 0.1 },
    });
  }
  return {
    type: "staging", id: "routes", gravity: { x: 0, y: -9.81, z: 0 }, clearance: null,
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, end: { type: "instant", id: "end" }, statements, bodies,
  };
}

test.each(["__proto__", "constructor", "bay/door"])("preserves the literal axis %s through changes and continuation", (axis) => {
  using compiler = new AutoMovieCompiler();
  const stage = scene(0);
  const changes: IAutoMovieStaging = {
    ...stage,
    statements: stage.statements.map((row) => row.type === "set" ? { ...row, axis } : row),
  };
  const hall: IAutoMovieEnvironmentDeclaration = {
    ...building, axes: { [axis]: ["A", "B", "C"] }, choices: { [axis]: "A" },
    entries: [box("wall", 4)],
  };
  assert.ok(compiler.replace([hall, changes]).success);
  const result = compiler.staging.motion({ staging: changes.id });
  assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
  const states = result.value.environmentStates!;
  assert.deepEqual(states.map((state) => Object.entries(state.choices['["hall"]']!)),
    ["A", "B", "C", "B", "C", "B", "C", "B", "C"].map((value) => [[axis, value]]));
  const carried = compiler.staging.motion({
    staging: { ...stage, id: "continued", statements: stage.statements.slice(0, 2) },
    continues: { motion: result.value, second: 0.25 },
  });
  assert.ok(carried.success, JSON.stringify(carried.success ? [] : carried.errors));
  assert.deepEqual(carried.value.environmentStates?.[0]?.choices, states[1]!.choices);
  assert.deepEqual(compiler.staging.motion({ staging: changes.id }), result);
});

test.each([
  [1, "portable"], [2, "portable"], [1, "host"], [2, "host"],
] as const)("each ordered switch is compared once across %i visits to three route origins (%s)", (repeats, mode) => {
  // Three reverse support comparisons and six forward route comparisons.
  // A, B, C and A all target D. B and C also reach D after A in the first lap.
  const base = scene(4 * repeats, [0, 0.25, 0.5, 0]);
  const routes: IAutoMovieStaging = {
    ...base,
    statements: base.statements.filter((statement) =>
      statement.type !== "set" || ["set1", "set2", "set3"].includes(statement.id),
    ).map((statement) => {
      if (statement.type === "set" && statement.id === "set3") return { ...statement, to: "D" };
      if (statement.type !== "path") return statement;
      const start = ["begin", "cut1", "cut2", "begin"][Number(statement.id.slice(4)) % 4]!;
      return { ...statement, during: { type: "interval", from: { type: "instant", id: start },
        to: { type: "instant", id: "end" } } };
    }),
  };
  const door: IAutoMovieEnvironmentDeclaration = {
    ...building, axes: { door: ["A", "B", "C", "D"] },
    entries: [...building.entries, box("door", 3, "D")],
  };
  const blocked: IAutoMovieEnvironmentDeclaration = {
    ...door,
    // Put only the last layout's door through the first path. A reverse
    // difference would test the old door and miss this obstruction.
    entries: [...building.entries, box("door", 0, "D", 1000)],
  };
  const install = AutoMovieGeometryEnvironment.install;
  const originals = new WeakMap<object, IAutoMovieCompiledEnvironment>();
  const visits = new Map<string, number>();
  using _layouts = vi.spyOn(AutoMovieGeometryEnvironment, "install").mockImplementation((...args) => {
    const open = install(...args);
    return (request): IAutoMovieCompilerEnvironment => {
      const queries = open(request);
      return {
        ...queries,
        compile(declaration) {
          const answer = queries.compile(declaration);
          if (!answer.success || typeof declaration === "string" || !("entries" in declaration)) return answer;
          const option = declaration.choices?.door ?? "A";
          const placements = new Proxy([...answer.value.placements], {
            get(target, key, receiver) {
              if (typeof key === "string" && /^\d+$/u.test(key))
                visits.set(option, (visits.get(option) ?? 0) + 1);
              return Reflect.get(target, key, receiver);
            },
          });
          const value = { ...answer.value, placements };
          originals.set(value, answer.value);
          return { ...answer, value };
        },
        collisionWorld: (layout) => queries.collisionWorld(typeof layout === "string" ? layout : originals.get(layout) ?? layout),
      };
    };
  });
  const options = mode === "host" ? { brands: types } : {};
  using compiler = new AutoMovieCompiler(options);
  assert.ok(compiler.replace([door, rig, routes]).success);
  const read = () => compiler.staging.motion({ staging: routes.id });
  const clear = read();
  assert.ok(clear.success, JSON.stringify(!clear.success && clear.errors));
  // The three reverse comparisons read A, B and C as destinations.
  // Forward destinations B, C and D have one, two and three origins.
  // The six source runs are B, C, D on removal and A, B, C on arrival.
  assert.deepEqual(Object.fromEntries(visits), { A: 2 * 256, B: 4 * 256, C: 5 * 256, D: 4 * 256 });
  assert.ok(compiler.replace([blocked, rig, routes]).success);
  const edited = read();
  using fresh = new AutoMovieCompiler(options);
  assert.ok(fresh.replace([blocked, rig, routes]).success);
  assert.deepEqual(edited, fresh.staging.motion({ staging: routes.id }));
  assert.ok(!edited.success && edited.errors.some(({ reason }) =>
    reason.includes('Route "path0"') && reason.includes("door") && reason.includes("0.75 s")));
  assert.ok(compiler.replace([door, rig, routes]).success);
  assert.deepEqual(read(), clear);
});

test("a route reader consumes one reserved body index per selection and none on reuse", () => {
  const trial = AutoMovieCompiler.createJobTrial();
  using observed = new AutoMovieCompiler({ trial: () => trial });
  using ordinary = new AutoMovieCompiler();
  const input = [building, rig, scene(2)];
  assert.ok(ordinary.replace(input).success);
  assert.ok(observed.replace(input).success);
  const expected = ordinary.staging.motion({ staging: "routes" });
  assert.ok(expected.success);
  const play = AutoMovieKinematicsMotionPlaying.prepare;
  const selected: number[] = [];
  using reservations = vi.spyOn(trial, "reserve");
  using _player = vi.spyOn(AutoMovieKinematicsMotionPlaying, "prepare").mockImplementation((props) => {
    if (props.bodies?.length === 1) {
      assert.equal(reservations.mock.calls.at(-1)?.[0], Int32Array.BYTES_PER_ELEMENT);
      assert.ok(trial.usage().live >= Int32Array.BYTES_PER_ELEMENT);
      selected.push(props.bodies[0]!);
    }
    return play(props);
  });
  assert.deepEqual(observed.staging.motion({ staging: "routes" }), expected);
  assert.deepEqual([...selected].sort((a, b) => a - b), [0, 1, 2]);
  assert.deepEqual(observed.staging.motion({ staging: "routes" }), expected);
  assert.equal(selected.length, 3);
  assert.equal(trial.usage().live, 0);
});

test.each([
  [8, "portable"], [16, "portable"], [8, "host"], [16, "host"],
] as const)("shares ordered layout differences across %i far routes (%s)", (count, mode) => {
  const work = { visits: 0, compiles: 0, bounds: 0, samples: 0 };
  const originals = new WeakMap<object, IAutoMovieCompiledEnvironment>();
  const install = AutoMovieGeometryEnvironment.install;
  using _layouts = vi.spyOn(AutoMovieGeometryEnvironment, "install").mockImplementation((...args) => {
    const open = install(...args);
    return (request): IAutoMovieCompilerEnvironment => {
      const queries = open(request);
      const compile: IAutoMovieCompilerEnvironment["compile"] = (declaration) => {
        const answer = queries.compile(declaration);
        if (!answer.success || typeof declaration === "string" || !("entries" in declaration)) return answer;
        ++work.compiles;
        const placements = new Proxy([...answer.value.placements], {
          get(target, key, receiver) {
            if (typeof key === "string" && /^\d+$/.test(key)) ++work.visits;
            return Reflect.get(target, key, receiver);
          },
        });
        const value = { ...answer.value, placements };
        originals.set(value, answer.value);
        return { ...answer, value };
      };
      return {
        ...queries, compile,
        collisionWorld: (layout) => queries.collisionWorld(typeof layout === "string" ? layout : originals.get(layout) ?? layout),
      };
    };
  });
  const bound = AutoMovieKinematicsMotionBounding.prepare;
  const selections = new Set<Int32Array>();
  using _bounds = vi.spyOn(AutoMovieKinematicsMotionBounding, "prepare").mockImplementation((motion) => {
    const prepared = bound(motion);
    return (props) => {
      ++work.bounds;
      if (props.bodies) selections.add(props.bodies);
      return prepared(props);
    };
  });
  const play = AutoMovieKinematicsMotionPlaying.prepare;
  using _player = vi.spyOn(AutoMovieKinematicsMotionPlaying, "prepare").mockImplementation((props) => {
    const answer = play(props);
    if (props.bodies?.length !== 1) return answer;
    return { ...answer, value: { ...answer.value, read(request: AutoMovieKinematicsMotionPlaying.IRead) {
      if (work.bounds) ++work.samples;
      return answer.value.read(request);
    } } };
  });
  using compiler = new AutoMovieCompiler(mode === "host" ? { brands: types } : {});
  assert.ok(compiler.replace([building, rig, scene(count)]).success);
  const result = compiler.staging.motion({ staging: "routes" });
  assert.ok(result.success, JSON.stringify(!result.success && result.errors.slice(0, 2).map(({ reason }) => reason)));
  assert.deepEqual(result.value.environmentStates?.map((state) => state.choices['["hall"]']?.door),
    ["A", "B", "C", "B", "C", "B", "C", "B", "C"]);
  // Three reverse pairs and two forward pairs. Only the forward pair of
  // destinations shares its origin lookup. Each bound consumes the same selection.
  assert.deepEqual(work, { compiles: 3, visits: (5 + 4) * 256, bounds: 8 * count, samples: 0 });
  assert.equal(selections.size, 1);
  const first = { ...work };
  assert.deepEqual(compiler.staging.motion({ staging: "routes" }), result);
  assert.deepEqual(work, first);
});
