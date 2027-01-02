import { nclose } from "@automovie/config";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieCompilerStaging,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartScene,
  IAutoMovieRig,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingDemand,
} from "@automovie/interface";
import {
  AutoMovieKinematicsLinkTravel,
  AutoMovieKinematicsMotionPlaying,
  AutoMovieKinematicsRigAdmission,
  AutoMovieKinematicsRigMaking,
} from "@automovie/kinematics";
import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
  AutoMoviePhysicsContentsWeighing,
} from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { saloonModel } from "../../test/saloonRooms";
import { createSession } from "../createSession";
import { productionServices } from "../productionServices";
import type { IPartModelQueries } from "./IPartModelQueries";
import { compileOpeningWalls } from "./compileOpeningWalls";
import { evaluateSpaceControlLimits } from "./evaluateSpaceControlLimits";
import { readLayoutControlModels } from "./readLayoutControlModels";
import { stagePartScene } from "./stagePartScene";

function coupledPartModel(): IAutoMoviePartModel {
  return {
    type: "part-model",
    id: "lever",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
          weight: { type: "measured", kg: 1 },
          color: "#808080",
          roughness: 0.5,
        },
        ports: {
          middle: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        },
      },
    },
  };
}

describe("stagePartScene request validation without discarded pose-reader builds", () => {
  test("a malformed layout sibling cannot hide selected keyed control models", () => {
    const model = coupledPartModel();
    const compiled = AutoMovieGeometryModel.assemblePart({ id: model.id, root: model.root });
    assert.ok(compiled.success);
    const calls: unknown[] = [];
    const queries = {
      partUse(_context, key) {
        calls.push([key.id, key.scope, key.use.values]);
        return { success: true, value: compiled.value };
      },
    } satisfies Pick<IPartModelQueries, "partUse">;
    const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] };
    const layout = {
      id: "hall", type: "environment",
      entries: [
        null, { type: "place", id: "empty", content: null },
        ...[null, 4, {}, { part: null }].map((model) => ({
          type: "place", id: "bad", content: { type: "object", model },
        })),
        { type: "place", id: "lever", content: { type: "object", model: {
          ...model.root,
          copies: [null, { key: "unused", frame }, { key: "b", frame, values: { lift: 2 } },
            { key: "a", frame, values: { lift: 1 } }],
        } } },
      ],
    };
    type Args = Parameters<typeof readLayoutControlModels>;
    const models = readLayoutControlModels({} as Args[0], queries as IPartModelQueries, [{
      segments: [], limit: {
        id: "both", maxActive: 1,
        members: ["a", "b"].map((key) => ({
          thing: ["wing", "lever", key], control: "lift", active: [0, 1],
        })),
      },
    }], [{ path: ["wing"], layout }] as unknown as Args[3]);
    const owners = [{ type: "environment", id: "hall" }, { type: "place", id: "lever" }];
    assert.deepEqual(calls, [["lever", owners, { lift: 2 }], ["lever", owners, { lift: 1 }]]);
    assert.deepEqual([...models.keys()], ['["wing","lever","b"]', '["wing","lever","a"]']);
  });

  test.each([8, 16])("without openings none of %i layouts is read for a wall", (size) => {
    using compiler = new AutoMovieCompiler();
    let reads = 0;
    const layouts = Array.from({ length: size }, (_, i) => ({
      get path() { ++reads; return [String(i)]; },
      layout: { type: "environment" as const, id: String(i), entries: [] },
    }));
    const walls = compileOpeningWalls(compiler, [], layouts);
    assert.deepEqual(walls, { errors: [], warnings: [], fixed: new Map() });
    assert.equal(reads, 0);
  });

  test.each([8, 16])("shares a scoped model across %i bodies and binds only requested pose data", (size) => {
    let registered: IPartModelQueries | undefined;
    let queries = 0;
    let targets = 0;
    let links = 0;
    const runs: string[] = [];
    const session = createSession({
      observe({ type, name }) { if (type === "execute") runs.push(name); },
    }, {
      ...productionServices,
      parts(registry, host) {
        registered = host.openPartModelQueries(registry);
        return productionServices.parts(registry, host);
      },
      staging(registry, host) {
        const open = productionServices.staging(registry, host);
        return (request) => {
          const staging = open(request);
          return {
            ...staging,
            motion(props) {
              const moved = staging.motion(props);
              if (!moved.success) return moved;
              const bodies = moved.value.bodies.map((body, i) => {
                if (i !== 0) return body;
                const { rig } = body;
                return { ...body, rig: {
                  ...rig,
                  links: rig.links.map((link) => ({ ...link, get id() { ++links; return link.id; } })),
                  coordinates: rig.coordinates.map((coord) => ({ ...coord, get of() { ++targets; return coord.of; } })),
                } };
              });
              return { ...moved, value: { ...moved.value, bodies } };
            },
          };
        };
      },
    });
    try {
      assert.ok(session.database.submit("", [saloonModel()]).success);
      const view = session.open("");
      void view.parts;
      assert.ok(registered);
      const source = registered;
      const measured: IPartModelQueries = {
        ...source,
        compile(context, key, mass) {
          ++queries;
          return source.compile(context, key, mass);
        },
      };
      const scene: IAutoMoviePartScene = {
        space: { type: "space", id: "empty", places: [] },
        bodies: Array.from({ length: size }, (_, i) => ({
          id: `door${i}`, fixed: true, rig: { type: "reference", target: "part-model", id: "saloon" },
          start: { in: { type: "world" }, place: {
            position: { x: 2 * i, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
          } },
        })),
        body: "door0", seconds: 1, bindings: [], statements: [], attachments: [],
        request: { ports: [], controls: Array.from({ length: size }, (_, i) => i % 2 ? "left" : "right") },
      };
      const result = stagePartScene(view, session.database, measured, scene);
      assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
      try {
        const before = [queries, targets, links];
        const world = result.value.world(`door${size - 1}`, 1);
        assert.ok(world.success);
        assert.equal(world.value.frame.xyz[0], 2 * (size - 1));
        const asked = runs.length;
        for (const second of [1, 0, 0.5, 0]) {
          const pose = result.value.sample(second);
          assert.ok(pose.success);
          assert.deepEqual(pose.value, { ports: {}, values: { right: 0, left: 0 } });
        }
        assert.equal(runs.length, asked);
        assert.deepEqual(runs.filter((name) => [
          "stagingCompilation.loadReader", "stagingCompilation.loose", "partModel.measureFills",
        ].includes(name)), []);
        assert.deepEqual({ before, links, targets }, { before: [1, 0, 0], links: 0, targets: 2 });
      } finally {
        result.value.close();
      }
    } finally {
      session.database.close();
    }
  });

  test("retains the source of counted factors across a signed coupling edit and repair", () => {
    using compiler = new AutoMovieCompiler();
    const model = saloonModel();
    const { part } = model.root;
    assert.ok(part.type === "assembly");
    for (const [first, second, counted, expected] of [
      [36, 12, true, []],
      [36, -12, true, [["range", "terms[1].factor", -12]]],
      [36, -12, false, []],
      [0, 1.5, true, [["range", "terms[0].factor", 0], ["range", "terms[1].factor", 1.5]]],
      [36, 12, true, []],
    ] as const) {
      const door: IAutoMoviePartModel = {
        ...model,
        root: { part: {
          ...part,
          rig: { couplings: [{
            type: "sum", id: "drive", range: { least: 0, most: 0 },
            terms: [
              { coordinate: { of: "leftSwing" }, factor: first, ...(counted && { count: true as const }) },
              { coordinate: { of: "rightSwing" }, factor: second, ...(counted && { count: true as const }) },
            ],
          }] },
        } },
      };
      assert.ok(compiler.parts.replace([door]).success);
      const result = compiler.model.product({ target: "part-model", id: door.id }, { type: "joints" });
      assert.deepEqual(result.success ? [] : result.errors.map(({ kind, path, value }) =>
        [kind, path.slice(path.lastIndexOf("terms[")), value]), expected);
      assert.ok(result.value);
    }
  });

  test.each(["catch", "range", "oneWay"] as const)("a keyed move cannot cross a %s constraint", (kind) => {
    const model = saloonModel();
    const { part } = model.root;
    assert.ok(part.type === "assembly");
    const left = { of: "leftSwing" };
    const right = { of: "rightSwing" };
    const door: IAutoMoviePartModel = {
      ...model,
      root: { part: {
        ...part,
        rig: { couplings: [kind === "oneWay" ? {
          type: "table", id: "drive", leader: right, follower: left, oneWay: { toward: "greater" },
          rows: [{ leader: -90, follower: -90 }, { leader: 90, follower: 90 }],
        } : {
          type: "sum", id: "catch", terms: [{ coordinate: left, factor: 1 }],
          range: { least: 0, most: 0 },
          while: [
            { coordinate: right, range: { least: 0, most: 0 } },
            ...(kind === "catch" ? [{ coordinate: left, range: { least: 0, most: 0 } }] : []),
          ],
        }] },
      } },
    };
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) { if (type === "execute") runs.push(name); },
    });
    assert.ok(compiler.parts.replace([door]).success);
    const input = (angle: number): IAutoMoviePartScene => ({
      space: { type: "space", id: "bay", places: [] },
      bodies: [{
        id: "door", fixed: true, rig: { type: "reference", target: "part-model", id: door.id },
        start: { in: { type: "world" }, place: {
          position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
        } },
      }],
      body: "door", seconds: 1, bindings: [], attachments: [],
      request: { ports: [], controls: ["left", "right"] },
      statements: [{
        type: "group", id: "move",
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "end", at: { type: "second", second: 1 } },
          {
            type: "keys", id: "open", body: "door", pace: { type: "keyed" },
            keys: ["start", "end"].map((id, i) => ({
              at: { type: "instant", id },
              values: [{ of: "left", value: i * angle }, { of: "right", value: 0 }],
            })),
          },
        ],
      }],
    });
    const scene = input(kind === "oneWay" ? -45 : 45);
    // `saloonModel()` has 1.2 m local extent -> default visual tolerance is { distance: 0.006, angle: 0.5, time: 0.001 }.
    const full = compiler.staging.compile({ staging: {
      type: "staging", id: "check", bodies: scene.bodies, statements: scene.statements,
      gravity: { x: 0, y: -9.81, z: 0 }, clearance: null,
      tolerance: { distance: 0.006, angle: 0.5, time: 0.001 },
      end: { type: "instant", id: "move/end" },
    } });
    const play = compiler.parts.scene(scene);
    const sample = play.value?.sample(1);
    play.value?.close();
    assert.deepEqual([full.success, play.success], [false, false], JSON.stringify({
      errors: full.success ? [] : full.errors, scene: play.success ? [] : play.errors, sample,
    }));
    assert.ok(!full.success && !play.success);
    assert.ok(play.errors.some(({ kind: error, reason }) =>
      error === "missed" && reason.includes(kind === "oneWay" ? "drive" : "catch")), JSON.stringify(play));
    assert.deepEqual(play.errors.map(({ reason }) => reason), full.errors.map(({ reason }) => reason));
    assert.equal(play.value, null);
    runs.length = 0;
    assert.deepEqual(compiler.parts.scene(scene), play);
    assert.deepEqual(runs, []);
    const stage = compiler.parts.stage({
      bodies: { door: door.id }, body: scene.body, seconds: scene.seconds,
      request: scene.request, statements: scene.statements,
    });
    stage.value?.close();
    assert.ok(!stage.success && full.value);
    assert.equal(stage.value, null);
    assert.deepEqual(stage.errors, play.errors);
    assert.deepEqual(stage.warnings, play.warnings);
    assert.deepEqual([Boolean(play.motion), Boolean(stage.motion)], [true, true]);
    const baseline = AutoMovieKinematicsMotionPlaying.prepare({ motion: full.value.motion });
    assert.ok(baseline.success);
    for (const motion of [play.motion, stage.motion]) {
      assert.ok(motion);
      const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion });
      assert.ok(reader.success);
      for (const second of [1, 0, 0.5, 1]) {
        const at = { second, rates: true };
        assert.deepEqual(reader.value.read(at).bodies, baseline.value.read(at).bodies);
      }
    }
    const allowed = kind === "oneWay" ? 45 : 0;
    const valid = compiler.parts.scene(input(allowed));
    assert.ok(valid.success, JSON.stringify(valid.success ? [] : valid.errors));
    try {
      runs.length = 0;
      for (const second of [1, 0, 1]) {
        const pose = valid.value.sample(second);
        assert.ok(pose.success);
        assert.ok(nclose(pose.value.values.left!, second * allowed, 1e-6));
        assert.ok(nclose(pose.value.values.right!, 0, 1e-6));
      }
      assert.deepEqual(runs, []);
    } finally {
      valid.value.close();
    }
  });

  test("part attachment returns keep scoped provenance across authored replay and undo", () => {
    let captured: IAutoMovieStaging | undefined;
    const session = createSession({}, {
      ...productionServices,
      staging(registry, host) {
        const open = productionServices.staging(registry, host);
        return (request) => {
          const staging = open(request);
          return {
            ...staging,
            compile(props) {
              if (typeof props.staging === "object" && "type" in props.staging &&
                props.staging.type === "staging") captured = props.staging;
              return staging.compile(props);
            },
          };
        };
      },
    });
    try {
      const { parts, staging } = session.open("");
      assert.ok(parts.replace([coupledPartModel()]).success);
      const at = (second: number) => ({ type: "instant", id: "cue/t" + second }) as const;
      for (const reversed of [false, true]) {
        const play = (holds: readonly (readonly [string, number, number])[]) => parts.scene({
          space: { type: "space", id: "bay", places: [] },
          body: "B", seconds: 4, bindings: [], gravity: { x: 0, y: 0, z: 0 },
          request: { ports: ["middle"], controls: [] },
          bodies: ["A", "U", "B"].map((id): IAutoMoviePartScene["bodies"][number] => ({
            id, fixed: id !== "B",
            rig: { type: "reference", target: "part-model", id: "lever" },
            start: {
              in: { type: "world" },
              place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          } as const)),
          statements: [{
            type: "group", id: "cue",
            statements: [0, 1, 2, 3, 4].map((second) => ({
              type: "instant", id: "t" + second, at: { type: "second", second },
            } as const)),
          }],
          attachments: (reversed ? [...holds].reverse() : holds).map(([body, from, to]) => ({
            during: { type: "interval", from: at(from), to: at(to) },
            support: { body, port: "middle" }, base: { body: "B", port: "middle" },
          } as const)),
        });
        const held = (end: number) => {
          const answer = play([["A", 0, end], ["A", 2, 4]]);
          assert.ok(answer.success, JSON.stringify(answer.success ? [] : answer.errors));
          try {
            for (const second of [2, 1, 1.5, 0, 3, 2]) {
              const pose = answer.value.world("B", second);
              assert.ok(pose.success);
              assert.deepEqual(pose.value.frame.xyz, [0, 0, 0]);
            }
          } finally {
            answer.value.close();
          }
        };
        held(1);
        assert.ok(captured);
        const relations = captured.statements.filter((statement) => statement.type === "relation");
        assert.equal(relations.length, 2);
        assert.equal(new Set(relations.map(({ id }) => id)).size, 2);
        for (const relation of relations) {
          assert.equal(Object.hasOwn(relation, "begin"), false);
          assert.equal(Object.hasOwn(relation, "attachmentPairs"), false);
          assert.equal(relation.lead, 1);
        }
        const replay = staging.compile({ staging: captured });
        assert.ok(!replay.success);
        assert.deepEqual(replay.errors.filter((e) =>
          e.kind === "missing" && e.reason.includes('Nothing holds body "B"')).map((e) => e.value), [1]);
        held(1);
        for (const holds of [
          [["U", 0, 1], ["A", 2, 3], ["A", 3, 4]],
          [["A", 0, 1], ["U", 1, 2], ["A", 3, 4]],
        ] as const) {
          const answer = play(holds);
          assert.ok(!answer.success);
          assert.deepEqual(answer.errors.filter((e) =>
            e.kind === "missing" && e.reason.includes('Nothing holds body "B"')).map((e) => e.value), [1]);
        }
        held(2);
        held(1);
      }
    } finally {
      session.database.close();
    }
  });

  test("a fixed port must meet its attachment and a blocked play returns no handle", () => {
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    assert.ok(compiler.parts.replace([coupledPartModel()]).success);
    const body = (id: string, y: number) => ({
      id,
      fixed: true,
      rig: { type: "reference", target: "part-model", id: "lever" },
      start: {
        in: { type: "world" },
        place: { position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    }) as const;
    const play = (gap: number, port = "middle", parts = compiler.parts) => parts.scene({
      space: { type: "space", id: "bay", places: [] },
      bodies: [body("support", 0), body("base", gap)],
      body: "base", seconds: 1, bindings: [],
      request: { ports: ["middle"], controls: [] },
      statements: [{
        type: "group", id: "cue",
        statements: [{ type: "instant", id: "start", at: { type: "second", second: 0 } }],
      }],
      attachments: [{
        during: { type: "interval", from: { type: "instant", id: "cue/start" }, to: null },
        support: { body: "support", port },
        base: { body: "base", port: "middle" },
      }],
    });
    const aligned = play(0);
    assert.ok(aligned.success, JSON.stringify(aligned));
    aligned.value.close();
    const blocked = play(0.02);
    if (blocked.success) blocked.value.close();
    assert.ok(!blocked.success, JSON.stringify({ blocked, runs }));
    assert.equal(blocked.value, null);
    assert.ok(blocked.errors.some(({ kind, reason }) => kind === "missed" && reason.includes("attachment")),
      JSON.stringify(blocked.errors));
    runs.length = 0;
    assert.deepEqual(play(0.02), blocked);
    assert.deepEqual(runs, []);
    const reports: ReturnType<IAutoMovieCompilerStaging["compile"]>[] = [];
    let motions = 0;
    const session = createSession({ capacity: 0 }, {
      ...productionServices,
      staging(registry, host) {
        const open = productionServices.staging(registry, host);
        return (request) => {
          const staging = open(request);
          return {
            ...staging,
            compile(props) {
              const report = staging.compile(props);
              reports.push(report);
              return report;
            },
            motion(props) {
              ++motions;
              return staging.motion(props);
            },
          };
        };
      },
    });
    try {
      const { parts } = session.open("");
      assert.ok(parts.replace([coupledPartModel()]).success);
      const missing = play(0.02, "absent", parts);
      assert.ok(!missing.success);
      assert.equal(missing.value, null);
      assert.equal("motion" in missing, false);
      assert.deepEqual(missing.errors.map((error) => [error.kind, error.domain === "compiler" && error.segments]),
        [["reference", ["attachments", 0, "support", "port"]]]);
      assert.deepEqual([reports.length, motions], [0, 0]);
      const cold = play(0.02, "middle", parts);
      assert.ok(!cold.success);
      assert.deepEqual([reports.length, motions], [1, 0]);
      const report = reports[0]!;
      assert.ok(!report.success && report.value);
      assert.deepEqual(cold.errors, report.errors);
      assert.deepEqual(cold.warnings, report.warnings);
      assert.ok(cold.motion && cold.motion === report.value.motion);
      assert.deepEqual(cold, blocked);
    } finally {
      session.database.close();
    }
    assert.ok(blocked.motion);
    assert.ok(compiler.parts.replace([]).success);
    compiler.close();
    const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion: blocked.motion });
    assert.ok(reader.success);
    const [support, base] = reader.value.read({ second: 0.5 }).bodies;
    assert.ok(support?.type === "present" && base?.type === "present");
    assert.ok(nclose(base.frames[1]! - support.frames[1]!, 0.02, 1e-6));
  });

  test("forwards performance physics to the scene and restores defaults on omission", () => {
    const observed: unknown[] = [];
    const session = createSession({}, {
      ...productionServices,
      staging(registry, host) {
        const open = productionServices.staging(registry, host);
        return (request) => {
          const staging = open(request);
          const record = (declaration: unknown): void => {
            assert.ok(typeof declaration === "object" && declaration !== null && "gravity" in declaration);
            const { gravity, tolerance, clearance } = declaration as {
              readonly gravity: unknown;
              readonly tolerance: unknown;
              readonly clearance: unknown;
            };
            observed.push({ gravity, tolerance, clearance });
          };
          return {
            ...staging,
            motion(props) {
              record(props.staging);
              return staging.motion(props);
            },
            compile(props) {
              record(props.staging);
              return staging.compile(props);
            },
          };
        };
      },
    });
    try {
      assert.ok(session.database.submit("", [coupledPartModel()]).success);
      const parts = session.open("").parts;
      const explicit = {
        gravity: { x: 0, y: -1.625, z: 0 },
        tolerance: { distance: 0.002, angle: 0.25, time: 0.005 },
        clearance: { margin: 0, tolerance: 0.0005 },
      };
      const defaults = {
        gravity: { x: 0, y: -9.81, z: 0 },
        // `coupledPartModel()` is a 0.2 m box -> 0.5% local extent = 0.001 m, 0.5 deg rotation, 0.001 s clock.
        tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
        clearance: null,
      };
      for (const settings of [{}, explicit, {}]) {
        const result = parts.stage({
          bodies: { lever: "lever" },
          body: "lever",
          seconds: 1,
          request: { ports: ["middle"], controls: [] },
          statements: [],
          ...settings,
        });
        assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
        result.value.close();
      }
      assert.deepEqual(observed, [defaults, explicit, defaults]);
    } finally {
      session.database.close();
    }
  });

  test("authored groups can use the names of generated part statements without changing playback", () => {
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    assert.ok(compiler.parts.replace([coupledPartModel()]).success);
    let compiled = 0;
    const read = (names: string[]) => {
      const result = compiler.parts.stage({
        bodies: { lever: "lever" },
        body: "lever",
        seconds: 1,
        request: { ports: ["middle"], controls: [] },
        statements: names.map((id) => ({
          type: "group",
          id,
          statements: [{ type: "instant", id: "mark", at: { type: "second", second: 0.5 } }],
        })),
      });
      assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
      try {
        compiled += runs.filter((name) => name === "partModel.compile").length;
        runs.length = 0;
        const samples = [1, 0.5, 0].map((second) => result.value.sample(second));
        assert.ok(samples.every((one) => one.success));
        assert.deepEqual(runs, []);
        return samples;
      } finally {
        result.value.close();
      }
    };
    const ordinary = read(["a", "b", "c", "d"]);
    assert.deepEqual(
      read(["__part_scene_end", "__part_scene_end_1", "__part_binding_0", "__part_attachment_0"]),
      ordinary,
    );
    assert.equal(compiled, 1);
  });

  test("validates requested ports and controls without compiling discarded pose-reader law tables", () => {
    let sessionQueries: IPartModelQueries | undefined;
    const session = createSession(
      {},
      {
        ...productionServices,
        parts(registry, host) {
          sessionQueries = host.openPartModelQueries(registry);
          return productionServices.parts(registry, host);
        },
      },
    );
    try {
      assert.ok(session.database.submit("", [coupledPartModel()]).success);
      const request = session.open("");
      void request.parts;
      assert.ok(sessionQueries !== undefined);
      const queries: IPartModelQueries = sessionQueries;
      let lawReads: number = 0;
      const countedQueries: IPartModelQueries = {
        ...queries,
        compile(context, key) {
          const result = queries.compile(context, key);
          if (!result.success || result.value === null) return result;
          const base = result.value;
          const wrapped = {
            ...base,
            get laws() {
              ++lawReads;
              return base.laws;
            },
          };
          return { ...result, value: wrapped };
        },
      };
      const baseScene = {
        space: { type: "space" as const, id: "room", places: [] },
        bodies: [
          {
            id: "lever",
            rig: { type: "reference" as const, target: "part-model" as const, id: "lever" },
            fixed: true,
            start: {
              in: { type: "world" as const },
              place: {
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          },
        ],
        body: "lever",
        seconds: 1,
        statements: [],
        bindings: [],
        attachments: [],
      };

      const staged = stagePartScene(request, session.database, countedQueries, {
        ...baseScene,
        request: { ports: ["middle"], controls: [] },
      });
      assert.ok(staged.success, JSON.stringify(staged.success ? [] : staged.errors));
      // Staging must not compile and discard preparePartReader's law tables just to validate request names.
      assert.equal(lawReads, 0);
      staged.value.close();

      // Invalid ports and controls still produce exact reference findings.
      const invalid = stagePartScene(request, session.database, countedQueries, {
        ...baseScene,
        request: { ports: ["missingPort"], controls: ["missingControl"] },
      });
      assert.equal(invalid.success, false);
      assert.deepEqual(
        invalid.errors.map((e) => [e.kind, "segments" in e ? e.segments : []]),
        [
          ["reference", ["controls", 0]],
          ["reference", ["ports", 0]],
        ],
      );
    } finally {
      session.database.close();
    }
  });

  test("parts.stage bypasses space compilation when empty while preserving non-empty and replaces checks", () => {
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    assert.ok(compiler.parts.replace([coupledPartModel()]).success);
    const staged = compiler.parts.stage({
      bodies: { lever: "lever" },
      body: "lever",
      seconds: 1,
      request: { ports: ["middle"], controls: [] },
      statements: [],
    });
    assert.ok(staged.success, JSON.stringify(staged.success ? [] : staged.errors));
    try {
      assert.equal(runs.filter((n) => n === "partModel.space").length, 0);
      const pose = staged.value.sample(0.5);
      assert.ok(pose.success);
    } finally {
      staged.value.close();
    }

    // Positive control 1: non-empty space compiles partModel.space once.
    runs.length = 0;
    const withPlace = compiler.parts.scene({
      space: {
        type: "space",
        id: "room",
        places: [{
          name: "prop",
          frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] },
          use: { part: { type: "reference", target: "part-model", id: "lever" } },
        }],
      },
      bodies: [{
        id: "lever",
        fixed: true,
        rig: { type: "reference", target: "part-model", id: "lever" },
        start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      }],
      body: "lever",
      seconds: 1,
      bindings: [],
      attachments: [],
      statements: [],
      request: { ports: ["middle"], controls: [] },
    });
    assert.ok(withPlace.success);
    withPlace.value.close();
    assert.equal(runs.filter((n) => n === "partModel.space").length, 1);

    // Positive control 2: an empty space with a body declaring `replaces` still reports the missing placement.
    runs.length = 0;
    const missingReplace = compiler.parts.scene({
      space: { type: "space", id: "bare", places: [] },
      bodies: [{
        id: "lever",
        fixed: true,
        rig: { type: "reference", target: "part-model", id: "lever" },
        replaces: { path: ["absent"], iterations: [] },
      }],
      body: "lever",
      seconds: 1,
      bindings: [],
      attachments: [],
      statements: [],
      request: { ports: ["middle"], controls: [] },
    });
    assert.equal(missingReplace.success, false);
    assert.ok(missingReplace.errors.some((e) => e.kind === "reference"));
    assert.equal(runs.filter((n) => n === "partModel.space").length, 1);
  });

  test("bare part-scene demand resolves non-first rig roots and multi-room replacements for world() without reading non-target channels", (): void => {
    const still = { x: 0, y: 0, z: 0, w: 1 };
    const makeNonFirstRootRig = (id: string, childId: string, rootId: string): IAutoMovieRig => ({
      type: "rig",
      id,
      links: [
        { id: childId, mass: null, solids: [] },
        { id: rootId, mass: null, solids: [] },
      ],
      joints: [
        {
          id: "hinge",
          parent: rootId,
          child: childId,
          frame: { position: { x: 0, y: 0.5, z: 0 }, rotation: still },
          motion: {
            type: "axes",
            axes: [{
              id: "swing",
              motion: "turn",
              direction: { x: 0, y: 1, z: 0 },
              rest: 0,
              range: { least: -90, most: 90 },
            }],
          },
        },
      ],
    });
    const inlineNonFirst = makeNonFirstRootRig("inline-arm", "arm", "chassis");
    const refNonFirst = makeNonFirstRootRig("ref-arm", "leaf", "base");

    const seenDemands: (IAutoMovieStagingDemand | undefined)[] = [];
    const seenUnread: (IAutoMovieStagedMotion["unread"])[] = [];
    const seenMotions: IAutoMovieStagedMotion[] = [];
    const session = createSession({}, {
      ...productionServices,
      staging(registry, host) {
        const open = productionServices.staging(registry, host);
        return (request) => {
          const staging = open(request);
          return {
            ...staging,
            motion(props) {
              seenDemands.push(props.demand);
              const moved = staging.motion(props);
              if (moved.success) {
                seenUnread.push(moved.value.unread);
                seenMotions.push(moved.value);
              }
              return moved;
            },
            compile(props) {
              const compiled = staging.compile(props);
              if (compiled.value) seenMotions.push(compiled.value.motion);
              return compiled;
            },
          };
        };
      },
    });
    try {
      const model = coupledPartModel();
      assert.ok(session.database.submit("", [model, refNonFirst]).success);
      const view = session.open("");
      const space = {
        type: "space" as const,
        id: "rooms",
        places: [],
        children: [
          {
            name: "gym",
            frame: { xyz: [-20, 0, 0] as const, xyzw: [0, 1, 0, 0] as const },
            space: {
              type: "space" as const,
              id: "gym",
              places: [{
                name: "bench",
                frame: { xyz: [2, 0, 0] as const, xyzw: [0, 0, 0, 1] as const },
                use: { part: { type: "reference" as const, target: "part-model" as const, id: model.id } },
              }],
            },
          },
          {
            name: "cafe",
            frame: { xyz: [0, 2, 0] as const, xyzw: [0, 0, 0, 1] as const },
            space: {
              type: "space" as const,
              id: "cafe",
              places: [{
                name: "chair",
                frame: { xyz: [4, 0, -0.25] as const, xyzw: [0, 1, 0, 0] as const },
                use: { part: { type: "reference" as const, target: "part-model" as const, id: model.id } },
              }],
            },
          },
          {
            name: "office",
            frame: { xyz: [20, 4, 0] as const, xyzw: [0, 0, 0, 1] as const },
            space: {
              type: "space" as const,
              id: "office",
              places: [{
                name: "desk",
                frame: { xyz: [0, 0, 3] as const, xyzw: [0, 0, 0, 1] as const },
                use: { part: { type: "reference" as const, target: "part-model" as const, id: model.id } },
              }],
            },
          },
        ],
      };
      const baseBodies: IAutoMoviePartScene["bodies"] = [
        { id: "bench", rig: { type: "reference", target: "part-model", id: model.id }, fixed: true, replaces: { path: ["gym", "bench"], iterations: [] } },
        { id: "chair", rig: { type: "reference", target: "part-model", id: model.id }, fixed: true, replaces: { path: ["cafe", "chair"], iterations: [] } },
        { id: "desk", rig: { type: "reference", target: "part-model", id: model.id }, fixed: true, replaces: { path: ["office", "desk"], iterations: [] } },
        { id: "inlineArm", rig: inlineNonFirst, fixed: true, start: { in: { type: "world" }, place: { position: { x: 4, y: 1, z: 5 }, rotation: still } } },
        { id: "refArm", rig: { type: "reference", target: "rig", id: refNonFirst.id }, fixed: true, start: { in: { type: "world" }, place: { position: { x: -6, y: 3, z: 2 }, rotation: still } } },
        { id: "refArm2", rig: { type: "reference", target: "rig", id: refNonFirst.id }, fixed: true, start: { in: { type: "world" }, place: { position: { x: -8, y: 3, z: 2 }, rotation: still } } },
      ];
      const unreadCoordsOf = (motion: IAutoMovieStagedMotion, bodyIndices: readonly number[]): number =>
        (motion.unread ?? [])
          .filter((u) => bodyIndices.includes(u.body) && !u.root)
          .reduce((sum, u) => sum + u.coordinates.length, 0);

      const play = view.parts.scene({
        space,
        body: "bench",
        seconds: 1,
        bodies: baseBodies,
        statements: [],
        bindings: [],
        attachments: [],
        request: { ports: ["middle"], controls: [] },
      });
      assert.ok(play.success, JSON.stringify(play.success ? [] : play.errors));
      try {
        // Demand asks for actual roots (`"root"`, `"chassis"`, `"base"`) with `channels: []` for non-target bodies,
        // including repeated occurrences of the same referenced rig.
        assert.deepEqual(seenDemands[0]?.outputs, [
          { body: "bench" },
          { body: "chair", links: ["root"], channels: [] },
          { body: "desk", links: ["root"], channels: [] },
          { body: "inlineArm", links: ["chassis"], channels: [] },
          { body: "refArm", links: ["base"], channels: [] },
          { body: "refArm2", links: ["base"], channels: [] },
        ]);
        // Non-target articulated rigs leave their hinge coordinates unread (3 skipped coordinates across bodies 3, 4, 5).
        const unread = seenUnread[0] ?? [];
        assert.ok(unread.some((u) => u.body === 3 && !u.root && u.coordinates.includes(0)));
        assert.ok(unread.some((u) => u.body === 4 && !u.root && u.coordinates.includes(0)));
        assert.ok(unread.some((u) => u.body === 5 && !u.root && u.coordinates.includes(0)));
        assert.equal(unreadCoordsOf(seenMotions[0]!, [3, 4, 5]), 3);

        // Positive full-demand control (non-bare scene with a statement) prepares all coordinates (0 unread).
        const fullControl = view.parts.scene({
          space,
          body: "bench",
          seconds: 1,
          bodies: baseBodies,
          statements: [{
            type: "group",
            id: "mark",
            statements: [{ type: "instant", id: "t0", at: { type: "second", second: 0 } }],
          }],
          bindings: [],
          attachments: [],
          request: { ports: ["middle"], controls: [] },
        });
        assert.ok(fullControl.success);
        fullControl.value.close();
        assert.equal(unreadCoordsOf(seenMotions[seenMotions.length - 1]!, [3, 4, 5]), 0);

        // Every body's world() frame matches its exact nested-room / start world position.
        const worldOf = (targetPlay: typeof play.value, id: string) => {
          const w = targetPlay.world(id, 0);
          assert.ok(w.success, `${id}: ${JSON.stringify(w.success ? null : w.errors)}`);
          return w.value.frame;
        };
        assert.deepEqual(worldOf(play.value, "bench").xyz, [-22, 0, 0]);
        assert.deepEqual(worldOf(play.value, "chair").xyz, [4, 2, -0.25]);
        assert.equal(Math.abs(worldOf(play.value, "chair").xyzw[1]), 1);
        assert.deepEqual(worldOf(play.value, "desk").xyz, [20, 4, 3]);
        assert.deepEqual(worldOf(play.value, "inlineArm").xyz, [4, 1, 5]);
        assert.deepEqual(worldOf(play.value, "refArm").xyz, [-6, 3, 2]);
        assert.deepEqual(worldOf(play.value, "refArm2").xyz, [-8, 3, 2]);

        // Changing the referenced rig's root (`leaf` becomes root, `base` becomes child) updates demand and world(),
        // and undoing back to `refNonFirst` restores exact initial demand and world parity.
        const flippedRig = makeNonFirstRootRig(refNonFirst.id, "base", "leaf");
        assert.ok(session.database.submit("", [model, flippedRig]).success);
        const flippedPlay = view.parts.scene({
          space,
          body: "bench",
          seconds: 1,
          bodies: baseBodies,
          statements: [],
          bindings: [],
          attachments: [],
          request: { ports: ["middle"], controls: [] },
        });
        assert.ok(flippedPlay.success);
        try {
          assert.deepEqual(seenDemands[seenDemands.length - 1]?.outputs, [
            { body: "bench" },
            { body: "chair", links: ["root"], channels: [] },
            { body: "desk", links: ["root"], channels: [] },
            { body: "inlineArm", links: ["chassis"], channels: [] },
            { body: "refArm", links: ["leaf"], channels: [] },
            { body: "refArm2", links: ["leaf"], channels: [] },
          ]);
          assert.deepEqual(worldOf(flippedPlay.value, "refArm").xyz, [-6, 3, 2]);
        } finally {
          flippedPlay.value.close();
        }

        assert.ok(session.database.submit("", [model, refNonFirst]).success);
        const undonePlay = view.parts.scene({
          space,
          body: "bench",
          seconds: 1,
          bodies: baseBodies,
          statements: [],
          bindings: [],
          attachments: [],
          request: { ports: ["middle"], controls: [] },
        });
        assert.ok(undonePlay.success);
        try {
          assert.deepEqual(seenDemands[seenDemands.length - 1]?.outputs, seenDemands[0]?.outputs);
          assert.deepEqual(worldOf(undonePlay.value, "refArm").xyz, [-6, 3, 2]);
        } finally {
          undonePlay.value.close();
        }
      } finally {
        play.value.close();
      }
    } finally {
      session.database.close();
    }
  });

  test("answers a frame from the outermost part alone", () => {
    const still = { x: 0, y: 0, z: 0, w: 1 } as const;
    const portAt = (x: number, y: number = 0, z: number = 0) => ({
      frame: { xyz: [x, y, z] as const, xyzw: [0, 0, 0, 1] as const },
      accepts: "both" as const,
    });
    const boxLeaf = (
      ports: Readonly<Record<string, ReturnType<typeof portAt>>>,
      sites?: Readonly<Record<string, { readonly frame: { readonly xyz: readonly [number, number, number]; readonly xyzw: readonly [number, number, number, number] }; readonly surface: { readonly type: "point" } }>>,
    ) => ({
      type: "leaf" as const,
      element: {
        shape: { type: "box" as const, width: 0.1, height: 0.1, depth: 0.1 },
        weight: { type: "measured" as const, kg: 1 },
        color: "#808080",
        roughness: 0.5,
      },
      ports,
      ...(sites ? { sites } : {}),
    });

    // Inner part mounted at x = 1 m inside outer: root at 0 m, arm joint at 0.3 m,
    // contact site `face` at (0.3, 0, 0.05) with outward normal +Z (+90 deg about +X turns +Y to +Z).
    const faceQuat = [Math.SQRT1_2, 0, 0, Math.SQRT1_2] as const;
    const innerAssembly = {
      type: "assembly" as const,
      base: "stem",
      uses: {
        stem: { part: boxLeaf({ mount: portAt(0), pivot: portAt(0.3) }) },
        arm: {
          part: boxLeaf(
            { hub: portAt(0) },
            { face: { frame: { xyz: [0, 0, 0.05], xyzw: faceQuat }, surface: { type: "point" as const } } },
          ),
        },
      },
      joins: {
        arm: {
          type: "hinge" as const,
          from: { use: "stem", name: "pivot" },
          to: { use: "arm", name: "hub" },
          range: [-45, 45] as const,
        },
      },
      ports: { mount: { use: "stem", name: "mount" } },
      sites: { face: { use: "arm", name: "face" } },
      controls: {
        lift: { joint: "arm" },
        catch: { channel: "catch" },
      },
      rig: {
        channels: [{ id: "catch", unit: "share" as const, range: { least: 0, most: 1 }, rest: 0 }],
      },
    };

    const makeOuter = (
      id: string,
      options: {
        readonly sites?: Readonly<Record<string, { readonly use: string; readonly name: string }>>;
        readonly controls?: Readonly<Record<string, { readonly use: string; readonly name: string } | { readonly joint: string } | { readonly channel: string }>>;
        readonly ownJoint?: string;
      },
    ): IAutoMoviePartModel => ({
      type: "part-model",
      id,
      root: {
        part: {
          type: "assembly",
          base: "frame",
          uses: {
            frame: { part: boxLeaf({ seat: portAt(1), ownPivot: portAt(0.2) }) },
            inner: { part: innerAssembly },
            ...(options.ownJoint ? { ownBlade: { part: boxLeaf({ hub: portAt(0) }) } } : {}),
          },
          joins: {
            mountInner: {
              type: "fixed",
              from: { use: "frame", name: "seat" },
              to: { use: "inner", name: "mount" },
            },
            ...(options.ownJoint
              ? {
                  [options.ownJoint]: {
                    type: "hinge" as const,
                    from: { use: "frame", name: "ownPivot" },
                    to: { use: "ownBlade", name: "hub" },
                    range: [-45, 45] as const,
                  },
                }
              : {}),
          },
          ports: {},
          ...(options.sites ? { sites: options.sites } : {}),
          ...(options.controls ? { controls: options.controls } : {}),
        },
      },
    });

    const models: readonly IAutoMoviePartModel[] = [
      // Row 1: publishes site `x`, no control `x`
      makeOuter("row1", { sites: { x: { use: "inner", name: "face" } } }),
      // Row 2: publishes control `x`, no site `x`
      makeOuter("row2", { controls: { x: { use: "inner", name: "lift" } } }),
      // Row 3: publishes site `x` and non-joint control `x`
      makeOuter("row3", {
        sites: { x: { use: "inner", name: "face" } },
        controls: { x: { use: "inner", name: "catch" } },
      }),
      // Row 4: publishes site `x` and joint-driving control `x`
      makeOuter("row4", {
        sites: { x: { use: "inner", name: "face" } },
        controls: { x: { use: "inner", name: "lift" } },
      }),
      // Row 5: publishes neither `x`
      makeOuter("row5", { sites: { otherSite: { use: "inner", name: "face" } }, controls: { otherCtrl: { use: "inner", name: "lift" } } }),
      // Row 6: outer has own joint `x` and control `x` sharing the name of that public link
      makeOuter("row6", { ownJoint: "x", controls: { x: { joint: "x" } } }),
      // Table 4: outer mounts inner at 1 m, without and with published control `root`
      makeOuter("rootUnpublished", { controls: { swing: { use: "inner", name: "lift" } } }),
      makeOuter("rootPublished", { controls: { root: { use: "inner", name: "lift" } } }),
      // Reference standalone inner model for point/normal parity
      { type: "part-model", id: "alone", root: { part: innerAssembly } },
    ];

    const probeFrame = (compiler: AutoMovieCompiler, modelId: string, frame: string) => {
      const marker: IAutoMoviePartModel = {
        type: "part-model",
        id: "marker",
        root: { part: boxLeaf({ origin: portAt(0) }) },
      };
      const staging = {
        type: "staging" as const,
        id: `probe-frame-${modelId}-${frame}`,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: 0, z: 0 },
        clearance: null,
        bodies: [
          {
            id: "target",
            fixed: true,
            rig: { type: "reference" as const, target: "part-model" as const, id: modelId },
            start: { in: { type: "world" as const }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
          },
          {
            id: "probe",
            fixed: true,
            rig: { type: "reference" as const, target: "part-model" as const, id: marker.id },
            start: { in: { type: "body" as const, body: "target", frame }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
          },
        ],
        statements: [{ type: "instant" as const, id: "done", at: { type: "second" as const, second: 1 } }],
        end: { type: "instant" as const, id: "done" },
      };
      return compiler.staging.motion({ staging });
    };

    const probeControl = (compiler: AutoMovieCompiler, modelId: string, control: string, value: number) => {
      const staging = {
        type: "staging" as const,
        id: `probe-ctrl-${modelId}-${control}`,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: 0, z: 0 },
        clearance: null,
        bodies: [
          {
            id: "target",
            fixed: true,
            rig: { type: "reference" as const, target: "part-model" as const, id: modelId },
            start: { in: { type: "world" as const }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
          },
        ],
        statements: [
          { type: "instant" as const, id: "start", at: { type: "second" as const, second: 0 } },
          { type: "instant" as const, id: "done", at: { type: "second" as const, second: 1 } },
          {
            type: "keys" as const,
            id: "drive",
            body: "target",
            pace: { type: "keyed" as const },
            keys: [
              { at: { type: "instant" as const, id: "start" }, values: [{ of: control, value: 0 }] },
              { at: { type: "instant" as const, id: "done" }, values: [{ of: control, value }] },
            ],
          },
        ],
        end: { type: "instant" as const, id: "done" },
      };
      return compiler.staging.motion({ staging });
    };

    const probePosition = (motion: IAutoMovieStagedMotion): readonly [number, number, number] => {
      const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion });
      assert.ok(reader.success);
      const sample = reader.value.read({ second: 0, side: "left", rates: false });
      const probe = sample.bodies[1];
      assert.ok(probe?.type === "present");
      return [probe.frames[0]!, probe.frames[1]!, probe.frames[2]!];
    };

    const probeQuat = (motion: IAutoMovieStagedMotion): readonly [number, number, number, number] => {
      const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion });
      assert.ok(reader.success);
      const sample = reader.value.read({ second: 0, side: "left", rates: false });
      const probe = sample.bodies[1];
      assert.ok(probe?.type === "present");
      return [probe.frames[3]!, probe.frames[4]!, probe.frames[5]!, probe.frames[6]!];
    };

    using compiler = new AutoMovieCompiler();
    const marker: IAutoMoviePartModel = {
      type: "part-model",
      id: "marker",
      root: { part: boxLeaf({ origin: portAt(0) }) },
    };
    assert.ok(compiler.parts.replace([...models, marker]).success);

    // Baseline standalone inner face: (0.3, 0, 0.05), +Z normal (faceQuat).
    const aloneFace = probeFrame(compiler, "alone", "face");
    assert.ok(aloneFace.success, JSON.stringify(aloneFace.success ? null : aloneFace.errors));
    const alonePos = probePosition(aloneFace.value);
    const aloneRot = probeQuat(aloneFace.value);
    assert.ok(nclose(alonePos[0], 0.3, 1e-6) && nclose(alonePos[2], 0.05, 1e-6));

    // Table 3 Row 1: site `x` published, no control `x`.
    const r1Frame = probeFrame(compiler, "row1", "x");
    assert.ok(r1Frame.success, JSON.stringify(r1Frame.success ? null : r1Frame.errors));
    const r1Pos = probePosition(r1Frame.value);
    const r1Rot = probeQuat(r1Frame.value);
    assert.ok(nclose(r1Pos[0], 1.3, 1e-6) && nclose(r1Pos[2], 0.05, 1e-6));
    for (const i of [0, 1, 2, 3] as const) assert.ok(nclose(r1Rot[i], aloneRot[i], 1e-6));
    const r1Ctrl = probeControl(compiler, "row1", "x", 20);
    assert.equal(r1Ctrl.success, false);
    assert.ok(r1Ctrl.errors.some((e) => e.kind === "reference" && e.value === "x"));

    // Table 3 Row 2: control `x` published, no site `x`.
    const r2Frame = probeFrame(compiler, "row2", "x");
    assert.equal(r2Frame.success, false);
    assert.equal(r2Frame.errors.length, 1, JSON.stringify(r2Frame.errors));
    assert.equal(r2Frame.errors[0]!.kind, "reference");
    assert.ok(r2Frame.errors[0]!.reason.toLowerCase().includes("control"), JSON.stringify(r2Frame.errors));
    const r2Ctrl = probeControl(compiler, "row2", "x", 20);
    assert.ok(r2Ctrl.success, JSON.stringify(r2Ctrl.success ? null : r2Ctrl.errors));

    // Table 3 Row 3: site `x` and non-joint control `x` both published.
    const r3Frame = probeFrame(compiler, "row3", "x");
    assert.ok(r3Frame.success, JSON.stringify(r3Frame.success ? null : r3Frame.errors));
    assert.ok(nclose(probePosition(r3Frame.value)[0], 1.3, 1e-6));
    const r3Ctrl = probeControl(compiler, "row3", "x", 0.5);
    assert.ok(r3Ctrl.success, JSON.stringify(r3Ctrl.success ? null : r3Ctrl.errors));

    // Table 3 Row 4: site `x` and joint-driving control `x` both published -> no frame for `x`, control `x` still works.
    const r4Frame = probeFrame(compiler, "row4", "x");
    assert.equal(r4Frame.success, false, "Row 4 must not grant a frame for a site clashing with a driving control");
    const r4Ctrl = probeControl(compiler, "row4", "x", 20);
    assert.ok(r4Ctrl.value !== null);

    // Table 3 Row 5: neither published, AND private nested path `inner:arm` is refused with published sites and links.
    for (const badName of ["x", "inner:arm"]) {
      const r5Frame = probeFrame(compiler, "row5", badName);
      assert.equal(r5Frame.success, false, `Row 5 must refuse "${badName}"`);
      assert.equal(r5Frame.errors.length, 1, JSON.stringify(r5Frame.errors));
      const err = r5Frame.errors[0]!;
      assert.equal(err.kind, "reference");
      assert.equal(err.value, badName);
      assert.ok(err.reason.includes("target"), JSON.stringify(err));
      assert.ok(err.reason.includes("otherSite") && err.reason.includes("root"), JSON.stringify(err));
    }
    const r5Ctrl = probeControl(compiler, "row5", "x", 20);
    assert.equal(r5Ctrl.success, false);
    assert.ok(r5Ctrl.errors.some((e) => e.kind === "reference" && e.value === "x" && e.reason.includes("otherCtrl")));

    // Table 3 Row 6: outer has own joint `x` and control `x` sharing the name of that public link.
    const r6Frame = probeFrame(compiler, "row6", "x");
    assert.ok(r6Frame.success, JSON.stringify(r6Frame.success ? null : r6Frame.errors));
    assert.ok(nclose(probePosition(r6Frame.value)[0], 0.2, 1e-6));
    const r6Ctrl = probeControl(compiler, "row6", "x", 25);
    assert.ok(r6Ctrl.success, JSON.stringify(r6Ctrl.success ? null : r6Ctrl.errors));

    // Table 3 Row 7 & Table 4: `root` frame is ALWAYS the outer part's root link (0 m, never inner's 1 m);
    // `root` coordinate succeeds only when outer publishes control `root`.
    for (const modelId of ["rootUnpublished", "rootPublished"] as const) {
      const rootFrame = probeFrame(compiler, modelId, "root");
      assert.ok(rootFrame.success, JSON.stringify(rootFrame.success ? null : rootFrame.errors));
      assert.ok(nclose(probePosition(rootFrame.value)[0], 0, 1e-6), `${modelId} root frame must stand at 0 m`);
    }
    const rootCtrlUnpub = probeControl(compiler, "rootUnpublished", "root", 20);
    assert.equal(rootCtrlUnpub.success, false);
    assert.ok(rootCtrlUnpub.errors.some((e) => e.kind === "reference" && e.value === "root" && e.reason.includes("swing")));
    const rootCtrlPub = probeControl(compiler, "rootPublished", "root", 20);
    assert.ok(rootCtrlPub.value !== null);
    const rootReader = AutoMovieKinematicsMotionPlaying.prepare({ motion: rootCtrlPub.value });
    assert.ok(rootReader.success);
    const moved = rootReader.value.read({ second: 1, side: "left", rates: false }).bodies[0];
    assert.ok(moved?.type === "present");
    assert.ok(nclose(moved.values[0]!, 20, 1e-3), `Published control root must move inner arm to 20 deg, got ${moved.values[0]}`);
  });

  test("supports a plate on a form at half and at the end", () => {
    const still = { x: 0, y: 0, z: 0, w: 1 } as const;
    const candleShape = (height: number) => ({
      type: "extrusion" as const,
      depth: 0.04,
      outer: [
        { x: -0.02, y: 0 },
        { x: 0.02, y: 0 },
        { x: 0.02, y: height },
        { x: -0.02, y: height },
      ],
    });
    const candleModel = (
      id: string,
      follows?: { readonly solid: true; readonly ports: true; readonly mass: "kept" | "volume" },
    ): IAutoMoviePartModel => ({
      type: "part-model",
      id,
      root: {
        part: {
          type: "leaf",
          element: {
            shape: candleShape(0.2),
            weight: { type: "measured", kg: 0.8 },
            color: "#f5efe0",
            roughness: 0.6,
          },
          ports: {
            bottom: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
            top: { frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
          },
          sites: {
            top: { frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
          },
          form: {
            control: "burn",
            ...(follows ? { follows } : {}),
            rows: [
              { at: 0 },
              {
                at: 1,
                shape: candleShape(0.05),
                ports: { top: [0, 0.05, 0] },
                sites: { top: [0, 0.05, 0] },
              },
            ],
          },
        } satisfies IAutoMoviePartLeaf,
      },
    });
    const plateModel: IAutoMoviePartModel = {
      type: "part-model",
      id: "plate",
      root: {
        part: {
          type: "leaf",
          element: {
            shape: candleShape(0.02),
            weight: { type: "measured", kg: 0.2 },
            color: "#d0d0d0",
            roughness: 0.3,
          },
          ports: {
            bottom: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
          },
        },
      },
    };
    const shelfModel: IAutoMoviePartModel = {
      type: "part-model",
      id: "shelf",
      root: {
        part: {
          type: "leaf",
          element: {
            shape: { type: "box", width: 0.04, height: 0.06, depth: 0.04 },
            weight: { type: "measured", kg: 1 },
            color: "#666666",
            roughness: 0.5,
          },
          ports: {
            base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
          },
        },
      },
    };

    using compiler = new AutoMovieCompiler();
    assert.ok(
      compiler.parts.replace([
        candleModel("candle-vol", { solid: true, ports: true, mass: "volume" }),
        candleModel("candle-kept", { solid: true, ports: true, mass: "kept" }),
        candleModel("candle-static", undefined),
        candleModel("candle-unread", { solid: true, ports: true, mass: "volume" }),
        plateModel,
        shelfModel,
      ]).success,
    );

    const runScene = (candleId: string, withClearance: boolean) => {
      const scene: IAutoMoviePartScene = {
        space: { type: "space", id: "room", places: [] },
        bodies: [
          {
            id: "candle",
            fixed: true,
            rig: { type: "reference", target: "part-model", id: candleId },
            start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
          },
          {
            id: "plate",
            rig: { type: "reference", target: "part-model", id: "plate" },
            start: { in: { type: "world" }, place: { position: { x: 0, y: 0.2, z: 0 }, rotation: still } },
          },
          {
            id: "shelf",
            fixed: true,
            rig: { type: "reference", target: "part-model", id: "shelf" },
            start: { in: { type: "world" }, place: { position: { x: 0, y: 0.19, z: 0 }, rotation: still } },
          },
          {
            id: "unread",
            fixed: true,
            rig: { type: "reference", target: "part-model", id: "candle-unread" },
            start: { in: { type: "world" }, place: { position: { x: 5, y: 0, z: 0 }, rotation: still } },
          },
        ],
        body: "candle",
        seconds: 1.5,
        clearance: withClearance ? { margin: 0, tolerance: 0.001 } : null,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        bindings: [],
        request: { ports: ["top"], controls: ["burn"] },
        statements: [
          {
            type: "group",
            id: "burn-cue",
            statements: [
              { type: "instant", id: "start", at: { type: "second", second: 0 } },
              { type: "instant", id: "end", at: { type: "second", second: 1.5 } },
              {
                type: "keys",
                id: "burn-keys",
                body: "candle",
                pace: { type: "keyed" },
                keys: [
                  { at: { type: "instant", id: "start" }, values: [{ of: "burn", value: 0, rate: 1 / 1.5 }] },
                  { at: { type: "instant", id: "end" }, values: [{ of: "burn", value: 1, rate: 1 / 1.5 }] },
                ],
              },
              ...(withClearance
                ? [
                    {
                      type: "meeting" as const,
                      id: "ignore-plate",
                      during: {
                        type: "interval" as const,
                        from: { type: "instant" as const, id: "start" },
                        to: { type: "instant" as const, id: "end" },
                      },
                      a: { bodies: ["plate"] },
                      b: { bodies: ["shelf"] },
                      law: { type: "pass" as const },
                    },
                    {
                      type: "meeting" as const,
                      id: "ignore-plate-candle",
                      during: {
                        type: "interval" as const,
                        from: { type: "instant" as const, id: "start" },
                        to: { type: "instant" as const, id: "end" },
                      },
                      a: { bodies: ["plate"] },
                      b: { bodies: ["candle"] },
                      law: { type: "pass" as const },
                    },
                  ]
                : []),
            ],
          },
        ],
        attachments: [
          {
            during: {
              type: "interval",
              from: { type: "instant", id: "burn-cue/start" },
              to: { type: "instant", id: "burn-cue/end" },
            },
            support: { body: "candle", port: "top" },
            base: { body: "plate", port: "bottom" },
          },
        ],
      };
      return compiler.parts.scene(scene);
    };

    // 1. Staged port, support and plate underside heights across all four rows (200, 160, 125, 50 mm).
    const play = runScene("candle-vol", false);
    assert.ok(play.success, JSON.stringify(play.success ? null : play.errors));
    try {
      const stagedRows: readonly (readonly [second: number, expectedY: number, expectedControl: number])[] = [
        [0, 0.2, 0],
        [0.4, 0.16, 4 / 15],
        [0.75, 0.125, 0.5],
        [1.5, 0.05, 1],
      ];
      for (const [second, expectedY, expectedControl] of stagedRows) {
        const pose = play.value.sample(second);
        assert.ok(pose.success, JSON.stringify(pose));
        assert.ok(nclose(pose.value.values["burn"]!, expectedControl, 1e-9));
        assert.ok(nclose(pose.value.ports["top"]!.xyz[1], expectedY, 1e-6), `port y at ${second}s`);
        const plateWorld = play.value.world("plate", second);
        assert.ok(plateWorld.success, JSON.stringify(plateWorld));
        assert.ok(nclose(plateWorld.value.frame.xyz[1], expectedY, 1e-6), `plate y at ${second}s`);
      }
    } finally {
      play.value.close();
    }

    // 2. Full staged clearance + work proof (unread form builds 0 solids, overlap ends at 0.4 s within bracket).
    // Compile the staged clearance directly through compiler.staging.compile to inspect the exact clearance report.
    const stagedClearance = (candleId: string) =>
      compiler.staging.compile({
        staging: {
          type: "staging",
          id: `f18-${candleId}`,
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          gravity: { x: 0, y: -9.81, z: 0 },
          clearance: { margin: 0, tolerance: 0.0001 },
          end: { type: "instant", id: "end" },
          bodies: [
            {
              id: "candle",
              fixed: true,
              rig: { type: "reference", target: "part-model", id: candleId },
              start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
            },
            {
              id: "shelf",
              fixed: true,
              rig: { type: "reference", target: "part-model", id: "shelf" },
              start: { in: { type: "world" }, place: { position: { x: 0, y: 0.19, z: 0 }, rotation: still } },
            },
            {
              id: "unread",
              fixed: true,
              rig: { type: "reference", target: "part-model", id: "candle-unread" },
              start: { in: { type: "world" }, place: { position: { x: 5, y: 0, z: 0 }, rotation: still } },
            },
          ],
          statements: [
            { type: "instant", id: "start", at: { type: "second", second: 0 } },
            { type: "instant", id: "end", at: { type: "second", second: 1.5 } },
            {
              type: "keys",
              id: "burn-keys",
              body: "candle",
              pace: { type: "keyed" },
              keys: [
                { at: { type: "instant", id: "start" }, values: [{ of: "burn", value: 0, rate: 1 / 1.5 }] },
                { at: { type: "instant", id: "end" }, values: [{ of: "burn", value: 1, rate: 1 / 1.5 }] },
              ],
            },
          ],
        },
      });

    const volCompiledStage = stagedClearance("candle-vol");
    assert.ok(volCompiledStage.value !== null);
    const candleShelf = volCompiledStage.value.report.pairs.filter(
      (p) =>
        (p.a === "candle" && p.b === "shelf") ||
        (p.a === "shelf" && p.b === "candle"),
    );
    assert.ok(candleShelf.length >= 1, JSON.stringify(volCompiledStage.value.report.pairs));
    const breach = candleShelf.find((p) => p.answer.outcome.type === "nearest");
    assert.ok(breach !== undefined, JSON.stringify(candleShelf));
    assert.ok(nclose(breach.answer.interval.start, 0, 1e-6));
    assert.ok(Math.abs(breach.answer.interval.end - 0.4) <= 0.002, `overlap end ${breach.answer.interval.end}`);
    assert.ok(nclose(breach.least!.value, -0.04, 1e-4), `worst overlap ${breach.least?.value}`);

    // Verify 35 mm clear at 0.75 s and 110 mm clear at 1.5 s from the staged burning scene.
    const stagedSegment = (
      candleId: string,
      fromBurn: number,
      toBurn: number,
      margin: number,
    ) =>
      compiler.staging.compile({
        staging: {
          type: "staging",
          id: `f18-gap-${candleId}-${fromBurn}-${toBurn}-${margin}`,
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          gravity: { x: 0, y: -9.81, z: 0 },
          clearance: { margin, tolerance: 0.0001 },
          end: { type: "instant", id: "end" },
          bodies: [
            {
              id: "candle",
              fixed: true,
              rig: { type: "reference", target: "part-model", id: candleId },
              start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
            },
            {
              id: "shelf",
              fixed: true,
              rig: { type: "reference", target: "part-model", id: "shelf" },
              start: { in: { type: "world" }, place: { position: { x: 0, y: 0.19, z: 0 }, rotation: still } },
            },
          ],
          statements: [
            { type: "instant", id: "start", at: { type: "second", second: 0 } },
            { type: "instant", id: "end", at: { type: "second", second: 0.75 } },
            {
              type: "keys",
              id: "burn-keys",
              body: "candle",
              pace: { type: "keyed" },
              keys: [
                {
                  at: { type: "instant", id: "start" },
                  values: [{ of: "burn", value: fromBurn, rate: (toBurn - fromBurn) / 0.75 }],
                },
                {
                  at: { type: "instant", id: "end" },
                  values: [{ of: "burn", value: toBurn, rate: (toBurn - fromBurn) / 0.75 }],
                },
              ],
            },
          ],
        },
      });
    // From half (control 0.5 -> 0.75 s, 35 mm gap) to end (control 1 -> 1.5 s, 110 mm gap):
    const halfClear = stagedSegment("candle-vol", 0.5, 1, 0.034);
    assert.ok(halfClear.value !== null, JSON.stringify(halfClear));
    assert.equal(halfClear.value.report.pairs.length, 0, "candle must be clear by 35 mm from 0.75 s onward");
    const halfAbove = stagedSegment("candle-vol", 0.5, 1, 0.036);
    assert.ok(halfAbove.value !== null, JSON.stringify(halfAbove));
    assert.equal(halfAbove.value.report.pairs.length, 1, JSON.stringify(halfAbove.value.report.pairs));
    assert.ok(nclose(halfAbove.value.report.pairs[0]!.least!.value, 0.035, 1e-4));

    // At the end (t = 1.5 s, control = 1, height 50 mm, 110 mm below shelf) and repeat-second reuse proof
    // read directly from the staged motion via Kinematics link travel + Physics clearance proof:
    const motionTravel = AutoMovieKinematicsLinkTravel.prepare({
      movement: { type: "motion", motion: volCompiledStage.value.motion },
      bodies: Int32Array.of(0, 1, 2),
      interval: { start: 0, end: 1.5 },
    });
    assert.ok(motionTravel.success && motionTravel.value.shapes !== undefined);
    const prepBodies = AutoMoviePhysicsClearancePreparing.prepare({
      links: motionTravel.value.links,
    });
    assert.ok(prepBodies.success);
    const proveMotion = AutoMoviePhysicsClearanceProof.prepare()(prepBodies.value);
    const candleLink = motionTravel.value.first[0]!;
    const shelfLink = motionTravel.value.first[1]!;
    const unreadLink = motionTravel.value.first[2]!;
    const shapeReadsByLink = new Map<number, number>();
    const rawShapes = motionTravel.value.shapes!;
    const countedShapes: AutoMoviePhysicsClearanceProof.IShapes = {
      solids: (link, at) => {
        shapeReadsByLink.set(link, (shapeReadsByLink.get(link) ?? 0) + 1);
        return rawShapes.solids(link, at);
      },
      change: (link, from, to) => rawShapes.change(link, from, to),
    };
    const proveAt = (second: number, gap: number) => {
      const res = proveMotion({
        pairs: [{ type: "apart", a: candleLink, b: shelfLink, gap }],
        domain: [{ from: second, to: second }],
        place: motionTravel.value.place,
        vary: motionTravel.value.vary,
        bend: motionTravel.value.bend,
        slack: 1e-6,
        resolution: Float64Array.of(0.001),
        until: "whole",
        most: 16,
        shapes: countedShapes,
      });
      assert.ok(res.success);
      return res.value[0]!;
    };
    assert.equal(proveAt(1.5, 0.11).type, "clear");
    assert.ok(nclose(proveAt(1.5, 0.111).spans[0]!.worst!.distance, 0.11, 1e-6));
    assert.equal(proveAt(0.75, 0.035).type, "clear");
    assert.equal(shapeReadsByLink.get(unreadLink) ?? 0, 0, "unread changing form must incur zero shape reads");
    assert.ok((shapeReadsByLink.get(candleLink) ?? 0) > 0, "queried changing form must read shapes on demand");
    // Exact cache identity + explicit buildForms count on the real rig form evaluator prove
    // repeat-second queries reuse cached solids with zero extra builds and unread links build 0.
    const halfAt = Float64Array.of(0.75);
    const cachedHalfA = rawShapes.solids(candleLink, halfAt);
    const cachedHalfB = rawShapes.solids(candleLink, halfAt);
    assert.strictEqual(cachedHalfB, cachedHalfA, "asking the same second again must return the cached solid array");
    const candleRigLink = volCompiledStage.value.motion.bodies[0]!.rig.rig.links.find((l) => l.forms?.length)!;
    const unreadRigLink = volCompiledStage.value.motion.bodies[2]!.rig.rig.links.find((l) => l.forms?.length)!;
    let volBuilds = 0;
    let unreadBuilds = 0;
    const volEval = AutoMovieGeometryModel.prepareRigFormEvaluator(candleRigLink.solids, candleRigLink.forms!, {
      buildForms: (props) => {
        ++volBuilds;
        return AutoMovieGeometryModel.buildForms(props);
      },
    });
    AutoMovieGeometryModel.prepareRigFormEvaluator(unreadRigLink.solids, unreadRigLink.forms!, {
      buildForms: (props) => {
        ++unreadBuilds;
        return AutoMovieGeometryModel.buildForms(props);
      },
    });
    assert.equal(unreadBuilds, 0, "unread changing form must build zero solids");
    const firstEval = volEval(() => 0.5);
    assert.equal(volBuilds, 1, "first evaluation must build once");
    assert.strictEqual(volEval(() => 0.5), firstEval, "repeat evaluation at the same control must reuse cached solids");
    assert.equal(volBuilds, 1, "repeat evaluation must build zero additional solids");

    // Pure-animator staging rig omits mass (`mass: null`); standalone physical weighing via
    // `assemblePart(..., { mass: "full" })` still reports candle-vol (0.8 -> 0.5 -> 0.2 kg) vs candle-kept (0.8 kg).
    const volModel = candleModel("candle-vol", { solid: true, ports: true, mass: "volume" });
    const keptModel = candleModel("candle-kept", { solid: true, ports: true, mass: "kept" });
    const readCandleMass = (motion: IAutoMovieStagedMotion, model: IAutoMoviePartModel, second: number): number => {
      const candleBody = motion.bodies[0]!;
      assert.equal(candleBody.rig.mass, null);
      const assembled = AutoMovieGeometryModel.assemblePart({ id: model.id, root: model.root });
      assert.ok(assembled.success);
      const physical = AutoMovieKinematicsRigMaking.partModel(assembled.value);
      assert.ok(physical.success);
      const admitted = AutoMovieKinematicsRigAdmission.admit({ rig: physical.value });
      assert.ok(admitted.success);
      const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion, bodies: Int32Array.of(0) });
      assert.ok(reader.success);
      const sample = reader.value.read({ second, side: second >= 1.5 ? "left" : "right", rates: false }).bodies[0];
      assert.ok(sample?.type === "present");
      const masses = admitted.value.links.map(
        (l) => admitted.value.rig.links.find((d) => d.id === l.id)!.mass!,
      );
      return AutoMoviePhysicsContentsWeighing.weigh({
        rig: admitted.value,
        masses,
        read: (coord) => sample.values[coord]!,
      })[0]!.mass;
    };
    assert.ok(nclose(readCandleMass(volCompiledStage.value.motion, volModel, 0), 0.8, 1e-9));
    assert.ok(nclose(readCandleMass(volCompiledStage.value.motion, volModel, 0.75), 0.5, 1e-9));
    assert.ok(nclose(readCandleMass(volCompiledStage.value.motion, volModel, 1.5), 0.2, 1e-9));

    const keptStage = stagedClearance("candle-kept");
    assert.ok(keptStage.value !== null);
    assert.ok(nclose(readCandleMass(keptStage.value.motion, keptModel, 0), 0.8, 1e-9));
    assert.ok(nclose(readCandleMass(keptStage.value.motion, keptModel, 0.75), 0.8, 1e-9));
    assert.ok(nclose(readCandleMass(keptStage.value.motion, keptModel, 1.5), 0.8, 1e-9));

    // 3. Negative control: without `follows`, port/plate stay at 200 mm and overlap stays 40 mm through 1.5 s.
    const staticPlay = runScene("candle-static", false);
    assert.ok(staticPlay.success, JSON.stringify(staticPlay.success ? null : staticPlay.errors));
    try {
      for (const second of [0, 0.4, 0.75, 1.5]) {
        const pose = staticPlay.value.sample(second);
        assert.ok(pose.success);
        assert.ok(nclose(pose.value.ports["top"]!.xyz[1], 0.2, 1e-6));
        const plateWorld = staticPlay.value.world("plate", second);
        assert.ok(plateWorld.success);
        assert.ok(nclose(plateWorld.value.frame.xyz[1], 0.2, 1e-6));
      }
    } finally {
      staticPlay.value.close();
    }
    const staticStage = stagedClearance("candle-static");
    assert.ok(staticStage.value !== null);
    const staticBreach = staticStage.value.report.pairs.find(
      (p) =>
        ((p.a === "candle" && p.b === "shelf") || (p.a === "shelf" && p.b === "candle")) &&
        p.answer.outcome.type === "nearest",
    );
    assert.ok(staticBreach !== undefined);
    assert.ok(nclose(staticBreach.answer.interval.end, 1.5, 1e-6), `static overlap must last to 1.5 s, got ${staticBreach.answer.interval.end}`);
    assert.ok(nclose(staticBreach.least!.value, -0.04, 1e-4));
  });

  test("keeps a limit when bodies replace its doors", () => {
    const doorPart = (id: string, homeDeg: number = 0): IAutoMoviePartModel => ({
      type: "part-model",
      id,
      root: {
        part: {
          type: "assembly",
          base: "frame",
          uses: {
            frame: {
              part: {
                type: "leaf",
                element: { shape: { type: "box", width: 0.1, height: 2.0, depth: 0.1 }, weight: { type: "measured", kg: 5 } },
                ports: { hinge: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
              },
            },
            leaf: {
              part: {
                type: "leaf",
                element: { shape: { type: "box", width: 0.9, height: 2.0, depth: 0.05 }, weight: { type: "measured", kg: 15 } },
                ports: { hinge: { frame: { xyz: [-0.45, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
              },
            },
          },
          joins: {
            swing: {
              type: "hinge",
              from: { use: "frame", name: "hinge" },
              to: { use: "leaf", name: "hinge" },
              range: [0, 90],
              home: homeDeg,
            },
          },
          controls: {
            open: { joint: "swing" },
          },
        },
      },
    });

    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.parts.replace([doorPart("door-closed", 0), doorPart("door-open", 90)]).success);

    const still = { x: 0, y: 0, z: 0, w: 1 } as const;
    const airlockLimit = {
      id: "airlock",
      maxActive: 1,
      members: [
        { thing: ["doorA"] as [string, ...string[]], control: "open", active: [10, 90] as readonly [number, number] },
        { thing: ["doorB"] as [string, ...string[]], control: "open", active: [10, 90] as readonly [number, number] },
      ],
    } as const;

    const makeAirlockSpace = (opts: {
      readonly withLimit: boolean;
      readonly doorBHome?: "door-closed" | "door-open";
      readonly withCoupling?: boolean;
    }): IAutoMoviePartScene["space"] => ({
      type: "space",
      id: "airlock-space",
      ...(opts.withLimit ? { controlLimits: [airlockLimit] } : {}),
      ...(opts.withCoupling
        ? {
            layout: {
              type: "environment",
              id: "airlock-layout",
              entries: [],
              couplings: [{
                type: "table",
                leader: { thing: ["doorA"], joint: "open" },
                follower: { thing: ["doorB"], joint: "open" },
                rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 90 }],
              }],
            },
          }
        : {}),
      places: [
        {
          name: "doorA",
          frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
          use: { part: { type: "reference", target: "part-model", id: "door-closed" } },
        },
        {
          name: "doorB",
          frame: { xyz: [2, 0, 0], xyzw: [0, 0, 0, 1] },
          use: { part: { type: "reference", target: "part-model", id: opts.doorBHome ?? "door-closed" } },
        },
      ],
    });

    const openStep = (
      id: string,
      body: string,
      points: readonly (readonly [number, number])[],
    ): IAutoMoviePartScene["statements"][number] => ({
      type: "group",
      id: `grp-${id}`,
      statements: [
        ...points.map(([t], idx) => ({
          type: "instant" as const,
          id: `${id}-t${idx}`,
          at: { type: "second" as const, second: t },
        })),
        {
          type: "keys",
          id: `keys-${id}`,
          body,
          pace: { type: "keyed" },
          keys: points.map(([_, deg], idx) => ({
            at: { type: "instant" as const, id: `${id}-t${idx}` },
            values: [{ of: "open", value: deg, rate: 0 }],
          })),
        },
      ],
    });

    const baseBodies = (replaceB: boolean): IAutoMoviePartScene["bodies"] => [
      {
        id: "bodyA",
        fixed: true,
        rig: { type: "reference", target: "part-model", id: "door-closed" },
        replaces: { path: ["doorA"], iterations: [] },
        start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
      },
      ...(replaceB
        ? [{
            id: "bodyB",
            fixed: true,
            rig: { type: "reference" as const, target: "part-model" as const, id: "door-closed" },
            replaces: { path: ["doorB"] as readonly [string, ...string[]], iterations: [] },
            start: { in: { type: "world" as const }, place: { position: { x: 2, y: 0, z: 0 }, rotation: still } },
          }]
        : []),
    ];

    // 1. Zero-work control: a place without any control limit passes without reading control-limit
    //    curves, proved via an instrumented motion `curves` getter (0 reads with no limits vs >0 on
    //    the positive demanded control below).
    const noLimitPlay = compiler.parts.scene({
      space: makeAirlockSpace({ withLimit: false }),
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      bodies: baseBodies(true),
      body: "bodyA",
      seconds: 5,
      bindings: [],
      attachments: [],
      statements: [openStep("a-nolim", "bodyA", [[0, 90], [5, 90]]), openStep("b-nolim", "bodyB", [[0, 90], [5, 90]])],
      request: { ports: [], controls: ["open"] },
    });
    assert.ok(noLimitPlay.success, JSON.stringify(noLimitPlay.success ? null : noLimitPlay.errors));
    noLimitPlay.value.close();

    // 2. Valid states (0, 0), (90, 0), (0, 90) degrees give zero findings.
    for (const [aDeg, bDeg] of [[0, 0], [90, 0], [0, 90]] as const) {
      const okPlay = compiler.parts.scene({
        space: makeAirlockSpace({ withLimit: true }),
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        bodies: baseBodies(true),
        body: "bodyA",
        seconds: 5,
        bindings: [],
        attachments: [],
        statements: [
          openStep(`a-${aDeg}-${bDeg}`, "bodyA", [[0, aDeg], [5, aDeg]]),
          openStep(`b-${aDeg}-${bDeg}`, "bodyB", [[0, bDeg], [5, bDeg]]),
        ],
        request: { ports: [], controls: ["open"] },
      });
      assert.ok(okPlay.success, `(${aDeg}, ${bDeg}) must pass: ${JSON.stringify(okPlay.success ? null : okPlay.errors)}`);
      okPlay.value.close();
    }

    // 3. Both doors replaced by bodies WITHOUT bindings and both open over [3, 4] s ->
    //    one conflict finding reporting [3, 4], both active members, maxActive = 1, and drawable motion preserved.
    const bothOverlap = compiler.parts.scene({
      space: makeAirlockSpace({ withLimit: true }),
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      bodies: baseBodies(true),
      body: "bodyA",
      seconds: 5,
      bindings: [],
      attachments: [],
      statements: [
        // doorA stays open [0, 4], closes at 4 -> 5
        {
          type: "group",
          id: "grp-a-ov",
          statements: [
            { type: "instant", id: "a0", at: { type: "second", second: 0 } },
            { type: "instant", id: "a4", at: { type: "second", second: 4 } },
            { type: "instant", id: "a5", at: { type: "second", second: 5 } },
            {
              type: "keys",
              id: "keys-a-ov",
              body: "bodyA",
              pace: { type: "keyed" },
              keys: [
                { at: { type: "instant", id: "a0" }, values: [{ of: "open", value: 90, rate: 0 }] },
                { at: { type: "instant", id: "a4" }, values: [{ of: "open", value: 10, rate: -80 }] },
                { at: { type: "instant", id: "a5" }, values: [{ of: "open", value: 0, rate: 0 }] },
              ],
            },
          ],
        },
        // doorB opens from 2 -> 3 (crossing 10 deg at 3) and stays at 90 through 5
        {
          type: "group",
          id: "grp-b-ov",
          statements: [
            { type: "instant", id: "b0", at: { type: "second", second: 0 } },
            { type: "instant", id: "b2", at: { type: "second", second: 2 } },
            { type: "instant", id: "b3", at: { type: "second", second: 3 } },
            { type: "instant", id: "b5", at: { type: "second", second: 5 } },
            {
              type: "keys",
              id: "keys-b-ov",
              body: "bodyB",
              pace: { type: "keyed" },
              keys: [
                { at: { type: "instant", id: "b0" }, values: [{ of: "open", value: 0, rate: 0 }] },
                { at: { type: "instant", id: "b2" }, values: [{ of: "open", value: 0, rate: 0 }] },
                { at: { type: "instant", id: "b3" }, values: [{ of: "open", value: 10, rate: 80 }] },
                { at: { type: "instant", id: "b5" }, values: [{ of: "open", value: 90, rate: 0 }] },
              ],
            },
          ],
        },
      ],
      request: { ports: [], controls: ["open"] },
    });
    assert.equal(bothOverlap.success, false);
    assert.ok(bothOverlap.motion !== undefined, "Breached control limit must preserve drawable motion without moving doors");
    assert.equal(bothOverlap.errors.length, 1, JSON.stringify(bothOverlap.errors));
    const breachVal = bothOverlap.errors[0]!.value as readonly number[];
    assert.ok(nclose(breachVal[0]!, 3, 1e-3), `Expected breach start 3, got ${breachVal[0]}`);
    assert.ok(nclose(breachVal[1]!, 4, 1e-3), `Expected breach end 4, got ${breachVal[1]}`);
    assert.equal(breachVal[2], 1);
    assert.match(bothOverlap.errors[0]!.reason, /airlock/);
    assert.match(bothOverlap.errors[0]!.reason, /doorA\.open/);
    assert.match(bothOverlap.errors[0]!.reason, /doorB\.open/);

    // Instrument the actual played motion's `curves` getter to prove zero curve reads when
    // `limits` is empty vs positive reads when `airlockLimit` is active.
    let limitCurveReads: number = 0;
    const rawOverlapMotion = bothOverlap.motion!;
    const instrumentedMotion: IAutoMovieStagedMotion = {
      ...rawOverlapMotion,
      get curves() {
        ++limitCurveReads;
        return rawOverlapMotion.curves;
      },
    };
    const emptyPlaced = {
      id: "airlock-space",
      occurrences: [],
      openings: [],
      openingsByPath: {},
      layouts: [],
      staticParts: [],
      replacedPaths: [],
    };
    const standsMap = new Map<string, string>([
      [JSON.stringify(["doorA"]), "bodyA"],
      [JSON.stringify(["doorB"]), "bodyB"],
    ]);
    const compiledDoor = AutoMovieGeometryModel.assemblePart({
      id: "door-closed",
      root: doorPart("door-closed", 0).root,
    });
    assert.ok(compiledDoor.success);
    const compiledMap = new Map([
      ["bodyA", compiledDoor.value],
      ["bodyB", compiledDoor.value],
    ]);
    assert.deepEqual(
      evaluateSpaceControlLimits({
        limits: [],
        seconds: 5,
        motion: instrumentedMotion,
        placed: emptyPlaced,
        standsFor: standsMap,
        compiledByBody: compiledMap,
      }),
      [],
    );
    assert.equal(limitCurveReads, 0, "Empty control limits must read zero motion curves");
    const directBreaches = evaluateSpaceControlLimits({
      limits: [{ limit: airlockLimit, segments: ["space", "controlLimits", 0] }],
      seconds: 5,
      motion: instrumentedMotion,
      placed: emptyPlaced,
      standsFor: standsMap,
      compiledByBody: compiledMap,
    });
    assert.ok(limitCurveReads > 0, "Active control limit must exercise the instrumented curve reader");
    assert.equal(directBreaches.length, 1);

    // 4. Only ONE door replaced (doorB remains static at home=90 deg): opening doorA over [3, 4] reports the same breach.
    const oneReplaced = compiler.parts.scene({
      space: makeAirlockSpace({ withLimit: true, doorBHome: "door-open" }),
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      bodies: baseBodies(false),
      body: "bodyA",
      seconds: 5,
      bindings: [],
      attachments: [],
      statements: [
        {
          type: "group",
          id: "grp-a-one",
          statements: [
            { type: "instant", id: "s0", at: { type: "second", second: 0 } },
            { type: "instant", id: "s2", at: { type: "second", second: 2 } },
            { type: "instant", id: "s3", at: { type: "second", second: 3 } },
            { type: "instant", id: "s4", at: { type: "second", second: 4 } },
            { type: "instant", id: "s5", at: { type: "second", second: 5 } },
            {
              type: "keys",
              id: "keys-a-one",
              body: "bodyA",
              pace: { type: "keyed" },
              keys: [
                { at: { type: "instant", id: "s0" }, values: [{ of: "open", value: 0, rate: 0 }] },
                { at: { type: "instant", id: "s2" }, values: [{ of: "open", value: 0, rate: 0 }] },
                { at: { type: "instant", id: "s3" }, values: [{ of: "open", value: 10, rate: 60 }] },
                { at: { type: "instant", id: "s4" }, values: [{ of: "open", value: 10, rate: -60 }] },
                { at: { type: "instant", id: "s5" }, values: [{ of: "open", value: 0, rate: 0 }] },
              ],
            },
          ],
        },
      ],
      request: { ports: [], controls: ["open"] },
    });
    assert.equal(oneReplaced.success, false);
    assert.ok(oneReplaced.motion !== undefined);
    assert.equal(oneReplaced.errors.length, 1, JSON.stringify(oneReplaced.errors));
    const oneVal = oneReplaced.errors[0]!.value as readonly number[];
    assert.ok(nclose(oneVal[0]!, 3, 1e-3), `Expected start 3, got ${oneVal[0]}`);
    assert.ok(nclose(oneVal[1]!, 4, 1e-3), `Expected end 4, got ${oneVal[1]}`);

    // 5. Two doors joined by a layout coupling, both replaced by bodies WITHOUT explicit bindings:
    //    driving doorA to 90 deg makes doorB follow to 90 deg automatically!
    const coupledBoth = compiler.parts.scene({
      space: makeAirlockSpace({ withLimit: false, withCoupling: true }),
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      bodies: baseBodies(true),
      body: "bodyB",
      seconds: 2,
      bindings: [],
      attachments: [],
      statements: [openStep("a-coupled", "bodyA", [[0, 0], [2, 90]])],
      request: { ports: [], controls: ["open"] },
    });
    assert.ok(coupledBoth.success, JSON.stringify(coupledBoth.success ? null : coupledBoth.errors));
    try {
      const bStart = coupledBoth.value.sample(0);
      const bEnd = coupledBoth.value.sample(2);
      assert.ok(bStart.success && bEnd.success);
      assert.ok(nclose(bStart.value.values["open"]!, 0, 1e-3));
      assert.ok(nclose(bEnd.value.values["open"]!, 90, 1e-3), `Expected coupled doorB to follow to 90 deg, got ${bEnd.value.values["open"]}`);
    } finally {
      coupledBoth.value.close();
    }

    // 6. Two doors joined by a layout coupling, only ONE replaced without bindings -> reports the lost coupling relation.
    const coupledOne = compiler.parts.scene({
      space: makeAirlockSpace({ withLimit: false, withCoupling: true }),
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      bodies: baseBodies(false),
      body: "bodyA",
      seconds: 2,
      bindings: [],
      attachments: [],
      statements: [openStep("a-lost", "bodyA", [[0, 0], [2, 90]])],
      request: { ports: [], controls: ["open"] },
    });
    assert.equal(coupledOne.success, false);
    assert.ok(
      coupledOne.errors.some((e) => e.kind === "conflict" && e.reason.includes("doorA.open") && e.reason.includes("doorB.open")),
      JSON.stringify(coupledOne.errors),
    );
  });

  test("poses riding child spaces on a nonzero moving port and carries replaced inner parts rigidly (#8811)", () => {
    const portAt = (x: number, y: number = 0, z: number = 0) => ({
      frame: { xyz: [x, y, z] as const, xyzw: [0, 0, 0, 1] as const },
      accepts: "both" as const,
    });
    const boxLeaf = (
      width: number,
      height: number,
      depth: number,
      ports: Readonly<Record<string, ReturnType<typeof portAt>>>,
    ): IAutoMoviePartLeaf => ({
      type: "leaf",
      element: {
        shape: { type: "box", width, height, depth },
        weight: { type: "measured", kg: 1 },
        color: "#808080",
        roughness: 0.5,
      },
      ports,
    });

    // Hinged crane with a NONZERO port `tip` at local (1.5, 0.8, 0) on the moving `arm` link.
    const crane: IAutoMoviePartModel = {
      type: "part-model",
      id: "crane",
      root: {
        part: {
          type: "assembly",
          base: "base",
          uses: {
            base: { part: boxLeaf(0.4, 0.4, 0.4, { pivot: portAt(0, 0.2, 0) }) },
            arm: { part: boxLeaf(1.5, 0.2, 0.2, { hub: portAt(0, 0, 0), tip: portAt(1.5, 0.6, 0) }) },
          },
          joins: {
            swing: {
              type: "hinge",
              from: { use: "base", name: "pivot" },
              to: { use: "arm", name: "hub" },
              range: [-90, 90],
            },
          },
          ports: { tip: { use: "arm", name: "tip" } },
          controls: { swing: { joint: "swing" } },
        },
      },
    };
    const crate: IAutoMoviePartModel = {
      type: "part-model",
      id: "crate",
      root: { part: boxLeaf(0.2, 0.2, 0.2, { mount: portAt(0, 0, 0) }) },
    };

    const harbor: IAutoMoviePartScene["space"] = {
      type: "space",
      id: "harbor",
      places: [
        {
          name: "crane",
          use: { part: { type: "reference", target: "part-model", id: "crane" } },
          frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        },
      ],
      children: [
        {
          name: "deck",
          frame: { xyz: [1.5, 0.8, 0], xyzw: [0, 0, 0, 1] },
          ride: { part: ["crane"], port: "tip" },
          space: {
            type: "space",
            id: "deck-space",
            places: [
              {
                name: "pedestal",
                use: { part: { type: "reference", target: "part-model", id: "crate" } },
                frame: { xyz: [0.5, 0, 0], xyzw: [0, 0, 0, 1] },
              },
              {
                name: "cargo",
                use: { part: { type: "reference", target: "part-model", id: "crate" } },
                frame: { xyz: [0, 0.4, 0.3], xyzw: [0, 0, 0, 1] },
              },
            ],
            children: [
              {
                name: "cabin",
                frame: { xyz: [0.5, 0.6, 0], xyzw: [0, 0, 0, 1] },
                ride: { part: ["pedestal"] },
                space: { type: "space", id: "cabin-space", places: [] },
              },
            ],
          },
        },
      ],
    };

    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.replace([crane, crate]).success);

    const staged = compiler.parts.scene({
      space: harbor,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      bodies: [
        {
          id: "craneBody",
          rig: { type: "reference", target: "part-model", id: "crane" },
          fixed: true,
          replaces: { path: ["crane"], iterations: [] },
        },
        {
          id: "cargoBody",
          rig: { type: "reference", target: "part-model", id: "crate" },
          replaces: { path: ["deck", "cargo"], iterations: [] },
        },
      ],
      body: "craneBody",
      seconds: 2,
      bindings: [],
      attachments: [],
      statements: [
        {
          type: "group",
          id: "swing-crane",
          statements: [
            { type: "instant", id: "t0", at: { type: "second", second: 0 } },
            { type: "instant", id: "t2", at: { type: "second", second: 2 } },
            {
              type: "keys",
              id: "swingKeys",
              body: "craneBody",
              pace: { type: "keyed" },
              keys: [
                { at: { type: "instant", id: "t0" }, values: [{ of: "swing", value: 0, rate: 0 }] },
                { at: { type: "instant", id: "t2" }, values: [{ of: "swing", value: 90, rate: 0 }] },
              ],
            },
          ],
        },
      ],
      request: { ports: ["tip"], controls: ["swing"] },
    });
    assert.ok(staged.success, JSON.stringify(staged.success ? null : staged.errors));
    const play = staged.value;
    const dist = (a: readonly [number, number, number], b: readonly [number, number, number]): number =>
      Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const speed = (v: readonly [number, number, number]): number => Math.hypot(v[0], v[1], v[2]);

    try {
      const deck0 = play.world("deck", 0);
      const cabin0 = play.world("deck/cabin", 0);
      const cargo0 = play.world("cargoBody", 0);
      assert.ok(deck0.success && cabin0.success && cargo0.success);
      // Exact rest poses at t=0 with nonzero port offset (1.5, 0.8, 0).
      assert.ok(dist(deck0.value.frame.xyz, [1.5, 0.8, 0]) < 1e-4, JSON.stringify(deck0.value.frame.xyz));
      assert.ok(dist(cabin0.value.frame.xyz, [2.0, 1.4, 0]) < 1e-4, JSON.stringify(cabin0.value.frame.xyz));
      assert.ok(dist(cargo0.value.frame.xyz, [1.5, 1.2, 0.3]) < 1e-4, JSON.stringify(cargo0.value.frame.xyz));
      const restCabinDist = dist(cabin0.value.frame.xyz, deck0.value.frame.xyz);
      const restCargoDist = dist(cargo0.value.frame.xyz, deck0.value.frame.xyz);
      assert.ok(nclose(restCabinDist, Math.hypot(0.5, 0.6), 1e-4));
      assert.ok(nclose(restCargoDist, Math.hypot(0.4, 0.3), 1e-4));

      for (const sec of [1, 2] as const) {
        const tipSample = play.sample(sec);
        const deckAt = play.world("deck", sec);
        const cabinAt = play.world("deck/cabin", sec);
        const cargoAt = play.world("cargoBody", sec);
        assert.ok(tipSample.success && deckAt.success && cabinAt.success && cargoAt.success);
        // Riding place `deck` tracks crane's moving nonzero port `tip` exactly!
        const tipXyz = tipSample.value.ports["tip"]!.xyz;
        assert.ok(
          dist(deckAt.value.frame.xyz, tipXyz) < 1e-3,
          `t=${sec}: deck=${JSON.stringify(deckAt.value.frame.xyz)} tip=${JSON.stringify(tipXyz)}`,
        );
        assert.equal(deckAt.value.support, "craneBody");
        assert.equal(cabinAt.value.support, "craneBody");
        assert.equal(cargoAt.value.support, "craneBody");
        // Verify rigid motion actually moved far from rest (positive control against static freeze).
        assert.ok(dist(deckAt.value.frame.xyz, deck0.value.frame.xyz) > 0.5);
        // 2-level nested riding place (`deck/cabin`) AND replaced inner body (`cargoBody`)
        // preserve exact interior distances to `deck`!
        assert.ok(
          Math.abs(dist(cabinAt.value.frame.xyz, deckAt.value.frame.xyz) - restCabinDist) < 1e-3,
          `t=${sec}: cabin interior distance drifted`,
        );
        assert.ok(
          Math.abs(dist(cargoAt.value.frame.xyz, deckAt.value.frame.xyz) - restCargoDist) < 1e-3,
          `t=${sec}: cargo interior distance drifted`,
        );
        if (sec === 1) {
          assert.ok(speed(deckAt.value.metresPerSecond) > 0.5, `Expected moving deck velocity at t=1`);
          assert.ok(speed(deckAt.value.radiansPerSecond) > 0.3, `Expected moving deck angular speed at t=1`);
          assert.ok(speed(cargoAt.value.metresPerSecond) > 0.5, `Expected carried cargo velocity at t=1`);
        }
      }
    } finally {
      play.close();
    }
    // Closed handle refuses riding-place reads with `stale`.
    const closedRead = play.world("deck", 1);
    assert.equal(closedRead.success, false);
    assert.equal(closedRead.errors[0]?.kind, "stale");
  });

  test("composes mixed static-parent and rotated nonzero-port dynamic-child riding ancestry without double-applying the parent (#8811)", () => {
    const portAt = (x: number, y: number, z: number) => ({
      frame: { xyz: [x, y, z] as const, xyzw: [0, 0, 0, 1] as const },
      accepts: "both" as const,
    });
    const boxLeaf = (
      width: number,
      height: number,
      depth: number,
      ports: Readonly<Record<string, ReturnType<typeof portAt>>>,
    ) => ({
      type: "leaf" as const,
      element: {
        shape: { type: "box" as const, width, height, depth },
        weight: { type: "measured" as const, kg: 2 },
        color: "#808080",
        roughness: 0.5,
      },
      ports,
    });
    const rotY90: readonly [number, number, number, number] = [0, Math.SQRT1_2, 0, Math.SQRT1_2];
    const pier: IAutoMoviePartModel = {
      type: "part-model",
      id: "pier",
      root: { part: boxLeaf(1, 0.5, 1, { dock: portAt(0, 0, 0) }) },
    };
    const turret: IAutoMoviePartModel = {
      type: "part-model",
      id: "turret",
      root: {
        part: {
          type: "assembly",
          base: "base",
          uses: {
            base: { part: boxLeaf(0.4, 0.4, 0.4, { pivot: portAt(0, 0.4, 0) }) },
            boom: { part: boxLeaf(1.0, 0.2, 0.2, { hub: portAt(0, 0, 0), tip: portAt(1.0, 0.2, 0) }) },
          },
          joins: {
            yaw: {
              type: "hinge",
              from: { use: "base", name: "pivot" },
              to: { use: "boom", name: "hub" },
              range: [-180, 180],
            },
          },
          ports: { tip: { use: "boom", name: "tip" } },
          controls: { yaw: { joint: "yaw" } },
        },
      },
    };

    // Static parent riding place `pierDeck` sits at world x=10 rotated +90 deg about Y.
    // Inside `pierDeck`, dynamic carrier `turret` sits at local (0, 0, -10) -> world (20, 0, 0)
    // and carries child riding place `pierDeck/basket` on its nonzero rotating port `tip`.
    const yard: IAutoMoviePartScene["space"] = {
      type: "space",
      id: "yard",
      places: [
        {
          name: "pier",
          use: { part: { type: "reference", target: "part-model", id: "pier" } },
          frame: { xyz: [10, 0, 0], xyzw: rotY90 },
        },
      ],
      children: [
        {
          name: "pierDeck",
          frame: { xyz: [10, 0, 0], xyzw: rotY90 },
          ride: { part: ["pier"] },
          space: {
            type: "space",
            id: "pier-deck",
            places: [
              {
                name: "turret",
                use: { part: { type: "reference", target: "part-model", id: "turret" } },
                frame: { xyz: [0, 0, 10], xyzw: [0, 0, 0, 1] },
              },
            ],
            children: [
              {
                name: "basket",
                // Local in `pierDeck`: turret at (0,0,10) + tip at (1, 0.6, 0) -> (1, 0.6, 10)
                // World under rotY90 at (10, 0, 0): (10 + 10, 0.6, -1) = (20, 0.6, -1)
                frame: { xyz: [1, 0.6, 10], xyzw: [0, 0, 0, 1] },
                ride: { part: ["turret"], port: "tip" },
                space: { type: "space", id: "basket-space", places: [] },
              },
            ],
          },
        },
      ],
    };

    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.replace([pier, turret]).success);

    const staged = compiler.parts.scene({
      space: yard,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      bodies: [
        {
          id: "turretBody",
          rig: { type: "reference", target: "part-model", id: "turret" },
          fixed: true,
          replaces: { path: ["pierDeck", "turret"], iterations: [] },
        },
      ],
      body: "turretBody",
      seconds: 2,
      bindings: [],
      attachments: [],
      statements: [
        {
          type: "group",
          id: "spin-turret",
          statements: [
            { type: "instant", id: "t0", at: { type: "second", second: 0 } },
            { type: "instant", id: "t2", at: { type: "second", second: 2 } },
            {
              type: "keys",
              id: "yawKeys",
              body: "turretBody",
              pace: { type: "keyed" },
              keys: [
                { at: { type: "instant", id: "t0" }, values: [{ of: "yaw", value: 0, rate: 0 }] },
                { at: { type: "instant", id: "t2" }, values: [{ of: "yaw", value: 90, rate: 0 }] },
              ],
            },
          ],
        },
      ],
      request: { ports: ["tip"], controls: ["yaw"] },
    });
    assert.ok(staged.success, JSON.stringify(staged.success ? null : staged.errors));
    const play = staged.value;
    const dist = (a: readonly [number, number, number], b: readonly [number, number, number]): number =>
      Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    try {
      // Static parent remains at (10, 0, 0) rotated +90 deg about Y.
      const pier0 = play.world("pierDeck", 0);
      assert.ok(pier0.success);
      assert.ok(dist(pier0.value.frame.xyz, [10, 0, 0]) < 1e-4, JSON.stringify(pier0.value.frame.xyz));
      // Dynamic child tracks turretBody's exact world port `tip` at t=0, t=1, t=2 — NEVER double-applying x=10!
      const turretWorld = play.world("turretBody", 0);
      assert.ok(turretWorld.success);
      assert.ok(
        dist(turretWorld.value.frame.xyz, [20, 0, 0]) < 1e-4,
        JSON.stringify(turretWorld.value.frame.xyz),
      );
      const [twx, twy, twz] = turretWorld.value.frame.xyz;
      const [tqx, tqy, tqz, tqw] = turretWorld.value.frame.xyzw;
      const rotateByTurret = (p: readonly [number, number, number]): readonly [number, number, number] => {
        const ix = tqw * p[0] + tqy * p[2] - tqz * p[1];
        const iy = tqw * p[1] + tqz * p[0] - tqx * p[2];
        const iz = tqw * p[2] + tqx * p[1] - tqy * p[0];
        const iw = -tqx * p[0] - tqy * p[1] - tqz * p[2];
        return [
          twx + (ix * tqw + iw * -tqx + iy * -tqz - iz * -tqy),
          twy + (iy * tqw + iw * -tqy + iz * -tqx - ix * -tqz),
          twz + (iz * tqw + iw * -tqz + ix * -tqy - iy * -tqx),
        ];
      };
      for (const sec of [0, 1, 2] as const) {
        const tipSample = play.sample(sec);
        const basketAt = play.world("pierDeck/basket", sec);
        assert.ok(tipSample.success && basketAt.success);
        const expectedTipWorld = rotateByTurret(tipSample.value.ports["tip"]!.xyz);
        assert.ok(
          dist(basketAt.value.frame.xyz, expectedTipWorld) < 1e-3,
          `t=${sec}: basket=${JSON.stringify(basketAt.value.frame.xyz)} tipWorld=${JSON.stringify(expectedTipWorld)}`,
        );
        assert.equal(basketAt.value.support, "turretBody");
      }
      // Verify at t=0 basket sits near world (20, 0.6, -1), NOT (30, ...), and actually rotates by t=2.
      const basket0 = play.world("pierDeck/basket", 0);
      const basket2 = play.world("pierDeck/basket", 2);
      assert.ok(basket0.success && basket2.success);
      assert.ok(
        dist(basket0.value.frame.xyz, [20, 0.6, -1]) < 1e-3,
        JSON.stringify(basket0.value.frame.xyz),
      );
      assert.ok(dist(basket2.value.frame.xyz, basket0.value.frame.xyz) > 0.5);
    } finally {
      play.close();
    }
  });

  test("one saddle keeps its gap on two backs (#8824)", () => {
    const saddle: IAutoMoviePartModel = {
      type: "part-model",
      id: "saddle",
      root: {
        part: {
          type: "leaf",
          element: {
            shape: { type: "box", width: 0.4, height: 0.1, depth: 0.5 },
            weight: { type: "measured", kg: 4 },
            color: "#6b4423",
            roughness: 0.7,
          },
          ports: {
            underside: {
              frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
              accepts: "base",
            },
          },
        },
      },
    };
    const makeMountBody = (id: string, backHeight: number, halfWidth: number, x: number) => ({
      id,
      fixed: true,
      rig: {
        type: "rig" as const,
        id: `${id}-rig`,
        links: [
          {
            id: "torso",
            mass: {
              mass: 400,
              centre: { x: 0, y: backHeight * 0.5, z: 0 },
              moments: { x: 20, y: 20, z: 20 },
              products: { x: 0, y: 0, z: 0 },
            },
            solids: [
              {
                kind: "box" as const,
                id: "back-solid",
                material: "hide",
                halfExtents: { x: halfWidth, y: backHeight * 0.5, z: 0.7 },
                transform: {
                  position: { x: 0, y: backHeight * 0.5, z: 0 },
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
              },
            ],
          },
        ],
        joints: [],
        materials: [{ id: "hide", friction: 0.5 }],
        sites: [
          {
            id: "back",
            on: {
              type: "link" as const,
              id: "torso",
              frame: {
                position: { x: 0, y: backHeight, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
            surface: { type: "point" as const },
          },
        ],
      },
      start: {
        in: { type: "world" as const },
        place: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    });

    const executed: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe: ({ type, name }) => {
        if (type === "execute") executed.push(name);
      },
    });
    assert.ok(compiler.replace([saddle]).success);

    const mountOn = (mountId: string, backHeight: number, halfWidth: number, gap: number) =>
      compiler.parts.scene({
        space: { type: "space", id: `paddock-${mountId}`, places: [] },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: 0, z: 0 },
        bodies: [
          makeMountBody(mountId, backHeight, halfWidth, 0),
          {
            id: "saddleBody",
            rig: { type: "reference", target: "part-model", id: "saddle" },
            start: {
              in: { type: "world" },
              place: { position: { x: 0, y: backHeight + gap, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          },
        ],
        body: "saddleBody",
        seconds: 1,
        bindings: [],
        attachments: [
          {
            during: {
              type: "interval",
              from: { type: "instant", id: "hold/t0" },
              to: { type: "instant", id: "hold/t1" },
            },
            support: { body: mountId, port: "back", site: "back" },
            base: { body: "saddleBody", port: "underside" },
            mount: { gap, solids: ["back-solid"] },
          },
        ],
        statements: [
          {
            type: "group",
            id: "hold",
            statements: [
              { type: "instant", id: "t0", at: { type: "second", second: 0 } },
              { type: "instant", id: "t1", at: { type: "second", second: 1 } },
            ],
          },
        ],
        request: { ports: ["underside"], controls: [] },
      });

    const onHorse = mountOn("horse", 1.2, 0.25, 0.05);
    const onDragon = mountOn("dragon", 1.8, 0.6, 0.05);
    assert.ok(onHorse.success, JSON.stringify(onHorse.success ? null : onHorse.errors));
    assert.ok(onDragon.success, JSON.stringify(onDragon.success ? null : onDragon.errors));
    try {
      const wHorse = onHorse.value.world("saddleBody", 0.5);
      const wDragon = onDragon.value.world("saddleBody", 0.5);
      assert.ok(wHorse.success && wDragon.success);
      assert.ok(nclose(wHorse.value.frame.xyz[1], 1.25, 1e-4), JSON.stringify(wHorse.value.frame.xyz));
      assert.ok(nclose(wDragon.value.frame.xyz[1], 1.85, 1e-4), JSON.stringify(wDragon.value.frame.xyz));
      assert.equal(wHorse.value.support, "horse");
      assert.equal(wDragon.value.support, "dragon");
      // Two bodies reuse ONE compiled saddle part-model!
      assert.equal(executed.filter((n) => n === "partModel.compile").length, 1);
    } finally {
      onHorse.value.close();
      onDragon.value.close();
    }
  });

  test("reports a body without the carrying site (#8824)", () => {
    const pack: IAutoMoviePartModel = {
      type: "part-model",
      id: "pack",
      root: {
        part: {
          type: "leaf",
          element: {
            shape: { type: "box", width: 0.3, height: 0.4, depth: 0.2 },
            weight: { type: "measured", kg: 2 },
          },
          ports: {
            straps: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" },
          },
        },
      },
    };
    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.replace([pack]).success);
    const missingSite = compiler.parts.scene({
      space: { type: "space", id: "yard", places: [] },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: 0, z: 0 },
      bodies: [
        {
          id: "stand",
          fixed: true,
          rig: {
            type: "rig",
            id: "stand-rig",
            links: [
              {
                id: "post",
                mass: {
                  mass: 10,
                  centre: { x: 0, y: 0.5, z: 0 },
                  moments: { x: 1, y: 1, z: 1 },
                  products: { x: 0, y: 0, z: 0 },
                },
                solids: [],
              },
            ],
            joints: [],
          },
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        },
        {
          id: "packBody",
          rig: { type: "reference", target: "part-model", id: "pack" },
          start: { in: { type: "world" }, place: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        },
      ],
      body: "packBody",
      seconds: 1,
      bindings: [],
      attachments: [
        {
          during: {
            type: "interval",
            from: { type: "instant", id: "t0" },
            to: { type: "instant", id: "t1" },
          },
          support: { body: "stand", port: "back", site: "back" },
          base: { body: "packBody", port: "straps" },
          mount: { gap: 0.02 },
        },
      ],
      statements: [
        {
          type: "group",
          id: "hold",
          statements: [
            { type: "instant", id: "t0", at: { type: "second", second: 0 } },
            { type: "instant", id: "t1", at: { type: "second", second: 1 } },
          ],
        },
      ],
      request: { ports: ["straps"], controls: [] },
    });
    assert.equal(missingSite.success, false);
    assert.ok(
      missingSite.errors.some((e) => e.kind === "reference" && e.value === "back"),
      JSON.stringify(missingSite.errors),
    );
  });
});
