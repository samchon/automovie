import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type { IAutoMovieCompiledEnvironment, IAutoMovieCompilerEnvironment, IAutoMovieEnvironmentDeclaration, IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import { AutoMovieKinematicsMotionBounding, AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";

const rotation = { x: 0, y: 0, z: 0, w: 1 };
const rig: IAutoMovieRig = {
  type: "rig", id: "point", links: [{
    id: "root", solids: [],
    mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 1, y: 1, z: 1 }, products: { x: 0, y: 0, z: 0 } },
  }],
};
const box = (id: string, x: number, option?: string): IAutoMovieEnvironmentDeclaration["entries"][number] => ({
  type: "place", id, place: { offset: { x, y: 0, z: 0 } },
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

function scene(count: number): IAutoMovieStaging {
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
    bodies.push({ id, rig: { type: "reference", target: "rig", id: "point" },
      start: { in: { type: "world" }, place: { position, rotation } } });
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

test.each([8, 16])("shares ordered layout differences across %i far routes", (count) => {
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
  using _bounds = vi.spyOn(AutoMovieKinematicsMotionBounding, "prepare").mockImplementation((motion) => {
    const prepared = bound(motion);
    return (props) => {
      ++work.bounds;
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
  using compiler = new AutoMovieCompiler();
  assert.ok(compiler.replace([building, rig, scene(count)]).success);
  const result = compiler.staging.motion({ staging: "routes" });
  assert.ok(result.success, JSON.stringify(!result.success && result.errors.slice(0, 2).map(({ reason }) => reason)));
  assert.deepEqual(result.value.environmentStates?.map((state) => state.choices['["hall"]']?.door),
    ["A", "B", "C", "B", "C", "B", "C", "B", "C"]);
  // Three reverse support pairs and two forward pairs. Count direct array
  // visits separately from the collision world's own scans.
  assert.deepEqual(work, { compiles: 3, visits: 5 * 2 * 256, bounds: 8 * count, samples: 0 });
  const first = { ...work };
  assert.deepEqual(compiler.staging.motion({ staging: "routes" }), result);
  assert.deepEqual(work, first);
});
