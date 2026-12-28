import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerStaging,
  IAutoMoviePartModel,
  IAutoMoviePartScene,
  IAutoMovieRig,
  IAutoMovieStagedMotion,
  IAutoMovieStagingDemand,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { saloonModel } from "../../test/saloonRooms";
import { createSession } from "../createSession";
import { productionServices } from "../productionServices";
import type { IPartModelQueries } from "./IPartModelQueries";
import { compileOpeningWalls } from "./compileOpeningWalls";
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
});
