import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieRig,
  IAutoMovieStagedLoad,
  IAutoMovieStaging,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "./AutoMovieCompiler";
import { AutoMovieCompilerStaging } from "./AutoMovieCompilerStaging";
import { compileStagingMotion } from "./internal/staging-compilation/compileStagingMotion";
import { registerPasses } from "./internal/staging-compilation/registerPasses";
import { createStorage } from "./internal/test/createStorage";
import { AutoMovieCompilerRecording } from "./services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "./services/AutoMovieCompilerStagingCompilation";
import { createDatabase } from "./internal/records/createDatabase";
import { read } from "./internal/test/read";

const still = { x: 0, y: 0, z: 0, w: 1 };
const origin = { position: { x: 0, y: 0, z: 0 }, rotation: still };
const ball: IAutoMovieRig = {
  type: "rig", id: "ball", links: [{
    id: "ball",
    mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: { x: 0, y: 0, z: 0 } },
    solids: [],
  }],
};
const falls = (id: string, line: number = 1): IAutoMovieStaging => ({
  type: "staging", id,
  location: { file: "falls.ts", line, column: 1 },
  tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
  gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: { type: "instant", id: "stop" },
  bodies: [{
    id: "ball", rig: { type: "reference", target: "rig", id: "ball" },
    start: { in: { type: "world" }, place: { position: { x: 0, y: 5, z: 0 }, rotation: still } },
  }],
  statements: [{ type: "instant", id: "stop", location: { file: "falls.ts", line: line + 1, column: 1 }, at: { type: "second", second: 1 } }],
});

function blockRig(id: string, size: number, massKg: number): IAutoMovieRig {
  return {
    type: "rig",
    id,
    materials: [{ id: "wood", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
    links: [{
      id: "block",
      mass: { mass: massKg, centre: { x: 0, y: size, z: 0 }, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } },
      solids: [{ kind: "box", id: "box", material: "wood", halfExtents: { x: size, y: size, z: size }, transform: { position: { x: 0, y: size, z: 0 }, rotation: still } }],
    }],
    sites: [
      { id: "under", on: { type: "link", id: "block", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } } }, surface: { type: "point" }, material: "wood" },
      { id: "over", on: { type: "link", id: "block", frame: { position: { x: 0, y: 2 * size, z: 0 }, rotation: still } }, surface: { type: "point" }, material: "wood" },
    ],
  };
}

function carryStaging(id: string, aboveRigId: string): IAutoMovieStaging {
  const at = (name: string): { readonly type: "instant"; readonly id: string } => ({ type: "instant", id: name });
  return {
    type: "staging",
    id,
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    end: at("stop"),
    bodies: [
      { id: "below", rig: blockRig("below-rig", 0.5, 5), fixed: true, start: { in: { type: "world" }, place: origin } },
      { id: "above", rig: { type: "reference", target: "rig", id: aboveRigId }, start: { in: { type: "body", body: "below", frame: "over" }, place: origin } },
    ],
    statements: [
      { type: "instant", id: "start", at: { type: "second", second: 0 } },
      { type: "instant", id: "mid", at: { type: "second", second: 1 } },
      { type: "instant", id: "stop", at: { type: "second", second: 2 } },
      {
        type: "path",
        id: "moves",
        during: { type: "interval", from: at("start"), to: at("stop") },
        pace: { type: "eased" },
        course: { type: "points", frame: { type: "body", body: "below" }, in: { type: "world" }, points: [{ place: { x: 1, y: 0, z: 0 } }], attitude: { type: "free" } },
      },
      {
        type: "relation",
        id: "stands",
        during: { type: "interval", from: at("start"), to: null },
        meet: "frames",
        lead: 1,
        a: { type: "body", body: "below", frame: "over" },
        b: { type: "body", body: "above", frame: "under" },
        hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      },
    ],
  };
}

describe("Stagings of a session", (): void => {
  test("a declared staging and the same one used in place have one motion", (): void => {
    const staging = new AutoMovieCompilerStaging();
    assert.ok(staging.replace([ball, falls("falls")]).success);
    const declared = staging.compile({ staging: "falls" });
    const local = staging.compile({ staging: falls("falls") });
    staging.close();
    assert.ok(declared.success && local.success);
    assert.equal(declared.value.motion.digest, local.value.motion.digest);
  });

  test("a continued body starts with the state that it had", (): void => {
    const staging = new AutoMovieCompilerStaging();
    assert.ok(staging.replace([ball]).success);
    const first = staging.compile({ staging: falls("falls") });
    assert.ok(first.success);
    const { bodies: [body], ...rest } = falls("goes-on");
    assert.ok(body);
    const { start: _start, ...continued } = body;
    const second = staging.compile({
      staging: { ...rest, bodies: [continued] }, continues: { motion: first.value.motion, second: 0.5 },
    });
    staging.close();
    assert.ok(second.success);
    assert.equal(second.value.motion.interval.start, 0);
  });

  test("a name that is not declared is refused with those that are", (): void => {
    const staging = new AutoMovieCompilerStaging();
    assert.ok(staging.replace([ball, falls("falls")]).success);
    const missing = staging.compile({ staging: "rises" });
    staging.close();
    assert.ok(!missing.success);
    const [error] = missing.errors;
    assert.equal(error?.kind, "reference");
    assert.deepEqual(error?.feasible, { kind: "alternatives", values: ["falls"] });
  });

  test("public replace() sequence handles named staging, scoped inline rig, model/supplied-model swap, removal, missing->restored, reordering, location-only moves, and mixed rejection with cold parity (Item 13)", (): void => {
    const executed: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe(event) {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    const coldFor = (decls: readonly (IAutoMovieRig | IAutoMovieStaging | IAutoMovieModelDeclaration | IAutoMovieSuppliedModel)[]) => {
      const fresh = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(fresh.replace(decls).success);
      return fresh;
    };
    const inlineStaging = (id: string, line: number): IAutoMovieStaging => ({
      ...falls(id, line),
      bodies: [{
        id: "ball",
        rig: { ...ball, id: "scoped-ball", location: { file: "inline.ts", line, column: 1 } },
        start: { in: { type: "world" }, place: { position: { x: 0, y: 3, z: 0 }, rotation: still } },
      }],
    });
    const propModel = (width: number): IAutoMovieModelDeclaration => ({
      type: "model",
      id: "prop",
      name: "Prop",
      draw: { family: "box", units: {} },
      physics: null,
      parts: [{ id: "body", shape: { type: "box", width, height: 1, depth: 1 } }],
    });
    try {
      // 1. Named staging + scoped inline rig + model declaration.
      const decl1 = [ball, falls("falls-a", 10), inlineStaging("inline-s", 20), propModel(2)] as const;
      assert.ok(compiler.replace(decl1).success);
      const c1 = coldFor(decl1);
      try {
        assert.deepEqual(compiler.staging.compile({ staging: "falls-a" }), c1.staging.compile({ staging: "falls-a" }));
        assert.deepEqual(compiler.staging.compile({ staging: "inline-s" }), c1.staging.compile({ staging: "inline-s" }));
        assert.deepEqual(compiler.model.product("prop", { type: "restExtent" }), c1.model.product("prop", { type: "restExtent" }));
      } finally {
        c1.close();
      }

      // 2. Same-id `model` -> `supplied-model` swap (shares the model id space).
      const propScene = compiler.model.product("prop", { type: "scene" });
      assert.ok(propScene.success);
      const { id: _id, ...sceneRest } = propScene.value;
      const suppliedProp: IAutoMovieSuppliedModel = {
        type: "supplied-model",
        id: "prop",
        source: { type: "asset", model: sceneRest },
      };
      const decl2 = [ball, falls("falls-a", 10), inlineStaging("inline-s", 20), suppliedProp] as const;
      assert.ok(compiler.replace(decl2).success);
      const c2 = coldFor(decl2);
      try {
        assert.deepEqual(
          compiler.model.product({ target: "supplied-model", id: "prop" }, { type: "restExtent" }),
          c2.model.product({ target: "supplied-model", id: "prop" }, { type: "restExtent" }),
        );
        // Back to declared model of wider size.
        const decl2b = [ball, falls("falls-a", 10), inlineStaging("inline-s", 20), propModel(5)] as const;
        assert.ok(compiler.replace(decl2b).success);
        const c2b = coldFor(decl2b);
        try {
          assert.deepEqual(compiler.model.product("prop", { type: "restExtent" }), c2b.model.product("prop", { type: "restExtent" }));
        } finally {
          c2b.close();
        }
      } finally {
        c2.close();
      }

      // 3. Removal: omitting `inline-s` removes it and updates feasible alternatives in index/by-id lookup.
      const decl3 = [ball, falls("falls-a", 10), falls("falls-b", 30)] as const;
      assert.ok(compiler.replace(decl3).success);
      const removedRes = compiler.staging.compile({ staging: "inline-s" });
      assert.ok(!removedRes.success);
      assert.equal(removedRes.errors[0]?.kind, "reference");
      assert.deepEqual(removedRes.errors[0]?.feasible, { kind: "alternatives", values: ["falls-a", "falls-b"] });

      // 4. Reordered roots preserve exact answers and update index order.
      const decl4 = [falls("falls-b", 30), falls("falls-a", 10), ball] as const;
      assert.ok(compiler.replace(decl4).success);
      const missingAfterReorder = compiler.staging.compile({ staging: "absent" });
      assert.ok(!missingAfterReorder.success);
      assert.deepEqual(missingAfterReorder.errors[0]?.feasible, { kind: "alternatives", values: ["falls-b", "falls-a"] });

      // 5. Location-only edit: zero solver re-executions, updated report source lines matching fresh cold session.
      assert.ok(compiler.staging.compile({ staging: "falls-a" }).success);
      executed.splice(0);
      const decl5 = [falls("falls-b", 30), falls("falls-a", 99), ball] as const;
      assert.ok(compiler.replace(decl5).success);
      const moved = compiler.staging.compile({ staging: "falls-a" });
      assert.ok(moved.success);
      assert.equal(moved.value.report.statements[0]?.location?.line, 100);
      assert.equal(executed.filter((n) => n === "stagingCompilation.played" || n === "stagingCompilation.motion" || n === "stagingCompilation.pose").length, 0);
      const c5 = coldFor(decl5);
      try {
        assert.deepEqual(moved, c5.staging.compile({ staging: "falls-a" }));
      } finally {
        c5.close();
      }

      // 6. Missing rig -> restored rig: failing reference recovers cleanly.
      assert.ok(compiler.replace([falls("falls-a", 99)]).success);
      const missingRig = compiler.staging.compile({ staging: "falls-a" });
      assert.ok(!missingRig.success);
      assert.ok(missingRig.errors.some((e) => e.kind === "reference"));
      assert.ok(compiler.replace([ball, falls("falls-a", 99)]).success);
      const restored = compiler.staging.compile({ staging: "falls-a" });
      assert.ok(restored.success);
      assert.equal(restored.value.motion.digest, moved.value.motion.digest);

      // 7. Mixed rejected replacement alongside a valid sibling: old valid `ball` is retained, valid sibling updates, omitted root disappears.
      const badBall = {
        ...ball,
        location: { file: "bad.ts", line: 7, column: 2 },
        extra: (): void => {},
      } as unknown as IAutoMovieRig;
      const mixedRes = compiler.replace([badBall, falls("falls-c", 50)]);
      assert.ok(!mixedRes.success);
      assert.equal(mixedRes.errors[0]?.kind, "function");
      assert.deepEqual(mixedRes.errors[0]?.segments, [0, "extra"]);
      assert.deepEqual(mixedRes.errors[0]?.sources, [{ file: "bad.ts", line: 7, column: 2 }]);
      // Retained `ball` lets valid sibling `falls-c` compile while omitted `falls-a` disappeared.
      const siblingCompiled = compiler.staging.compile({ staging: "falls-c" });
      assert.ok(siblingCompiled.success);
      assert.ok(!compiler.staging.compile({ staging: "falls-a" }).success);
      const c7 = coldFor([ball, falls("falls-c", 50)]);
      try {
        assert.deepEqual(siblingCompiled, c7.staging.compile({ staging: "falls-c" }));
      } finally {
        c7.close();
      }
    } finally {
      compiler.close();
    }
  });

  const released = (rig: IAutoMovieRig, axes: "open" | "aligned" | "opposed"): IAutoMovieStaging => {
    const base = carryStaging("transit", rig.id);
    return {
      ...base,
      statements: base.statements.map((one) => one.type === "relation" ? {
        ...one,
        during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "mid" } },
        hold: axes === "open" ? one.hold : {},
        b: axes === "aligned"
          ? { type: "offset", from: one.b, by: { position: origin.position, rotation: { x: 1, y: 0, z: 0, w: 0 } } }
          : one.b,
      } : one),
    };
  };

  test("opposing site normals need a half turn when all axes are held", (): void => {
    for (const axes of ["open", "aligned", "opposed"] as const) {
      const size = 0.1;
      const rig = blockRig("cargo", size, 2);
      const stage = released(rig, axes);
      const compiler = new AutoMovieCompiler();
      try {
        assert.ok(compiler.replace([rig, stage]).success);
        const motion = compiler.staging.motion({ staging: stage.id });
        const loads = compiler.staging.prepareLoads({ staging: stage.id });
        assert.ok(motion.value && loads.value);
        if (axes === "opposed") {
          assert.ok(!motion.success && !loads.success);
          assert.deepEqual(motion.errors, loads.errors);
          assert.equal(motion.errors.length, 1);
          const [error] = motion.errors;
          assert.equal(error!.kind, "conflict");
          assert.deepEqual(error!.segments, ["bodies", 1]);
          const overlap = error!.value;
          assert.ok(Array.isArray(overlap) && overlap[0] === 1);
          assert.ok(Math.abs(overlap[1] - 2 * size) < stage.tolerance.distance);
        } else assert.ok(motion.success && loads.success);

        const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: motion.value });
        assert.ok(player.success);
        const sample = player.value.read({ second: 1, side: "left" });
        const body = sample.bodies[1]!;
        assert.ok(body.type === "present");
        // The box extends along its local +Y from the site at its lower face.
        const up = 1 - 2 * (body.frames[3]! * body.frames[3]! + body.frames[5]! * body.frames[5]!);
        assert.equal(up, axes === "opposed" ? -1 : 1);
        assert.deepEqual(loads.value.read({ second: 1, side: "right" }), [null]);
      } finally {
        compiler.close();
      }
    }
  });

  test("zero angular rate at release is local to the boundary of the free motion", (): void => {
    const rig = blockRig("cargo", 0.1, 2);
    const stage = released(rig, "open");
    const compiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.replace([rig, stage]).success);
      const motion = compiler.staging.motion({ staging: stage.id });
      assert.ok(motion.success);
      const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: motion.value });
      assert.ok(player.success);
      const free = motion.value.bodies[1]!.placements.find((one) => one.interval.start === 1);
      assert.ok(free?.type === "free");
      const attitude = motion.value.curves[free.attitude]!;
      const at = (second: number, side: "left" | "right") => {
        const body = player.value.read({ second, side, rates: true }).bodies[1]!;
        assert.ok(body.type === "present" && body.velocities);
        return { frame: body.frames, turn: body.velocities.subarray(3) };
      };
      const before = at(1, "left");
      const after = at(1, "right");
      assert.deepEqual(before.frame, after.frame);
      assert.ok(before.turn.every((value) => value === 0) && after.turn.every((value) => value === 0));
      const rate = new Float64Array(4);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(attitude, 1, "right", new Float64Array(4), rate);
      assert.ok(rate.every((value) => value === 0));
      // A subsequent impact may turn the load. Seeking past it cannot change the release.
      const later = at(1.5, "right");
      assert.ok(later.frame[0]! > after.frame[0]!);
      assert.deepEqual(at(1, "right"), after);
      assert.deepEqual(at(1, "left"), before);
    } finally {
      compiler.close();
    }
  });

  test("a point load distinguishes an offset centre from a centred one during acceleration", (): void => {
    const original = blockRig("cargo", 0.1, 2);
    const link = original.links[0]!;
    assert.ok(link.mass);
    const centred = { ...original, links: [{ ...link, mass: { ...link.mass, centre: origin.position } }] };
    const stage = released(original, "open");
    const compiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.replace([stage, original]).success);
      const request = { staging: stage.id };
      const offset = compiler.staging.prepareLoads(request);
      assert.ok(offset.success);
      assert.ok(compiler.update(centred).success);
      const point = compiler.staging.prepareLoads(request);
      assert.ok(point.success);
      for (const [second, side] of [[59 / 60, "left"], [0.5, "right"], [23 / 24, "right"]] as const) {
        const time = { second, side };
        const [load] = point.value.read(time);
        assert.ok(load?.type === "loaded");
        assert.ok(Math.abs(load.force.y - link.mass.mass * 9.81) < 0.02);
        assert.ok(load.force.x > 0);
        // Moving the line of this horizontal force off the centre would require a couple.
        assert.ok(link.mass.centre.y * load.force.x > 0);
        assert.deepEqual(offset.value.read(time), [
          { type: "unknown", missing: "contacts that can bear what relation stands holds" },
        ]);
      }
      for (const reader of [point.value, offset.value]) {
        assert.equal(reader.read({ second: 1, side: "left" })[0]?.type, "loaded");
        assert.deepEqual(reader.read({ second: 1, side: "right" }), [null]);
      }
    } finally {
      compiler.close();
    }
  });

  test("a free root leaves one carrier with exactly the rate of the contact", (): void => {
    const trials: { height: number; direction: number; locked: boolean; calls: unknown[]; errors: string[] }[] = [];
    const speed = (pose: IAutoMovieResolvedPose | null) =>
      pose?.bodies.map(({ body, root, velocity }) => [body, root.position.x, velocity?.linear.x]);
    const snapshot = (pieces: readonly IAutoMovieResolvedPieces[]) =>
      pieces.flatMap(({ body, holder, interval, place }) => {
        if (interval.start > 1 || interval.end < 1 || !place) return [];
        const side = interval.start === 1 ? "right" : "left";
        const position = new Float64Array(3);
        const rate = new Float64Array(3);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(place, 1, side, position, rate);
        return [[body, holder, interval.start, interval.end, position[0], rate[0]]];
      });
    for (const direction of [1, -1]) for (const locked of [false, true]) for (const height of [0.1, 0.2]) {
      const cube = blockRig("cargo", 0.2, 2);
      const link = cube.links[0]!;
      assert.ok(link.mass);
      const rig = { ...cube, links: [{ ...link, mass: { ...link.mass, centre: { x: 0, y: height, z: 0 } } }] };
      const base = carryStaging("transit", rig.id);
      const staging: IAutoMovieStaging = {
        ...base,
        statements: base.statements.map((one) => one.type === "relation" ? {
          ...one,
          during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "mid" } },
          ...(locked ? {
            hold: {},
            b: { type: "offset" as const, from: one.b, by: { position: origin.position, rotation: { x: 1, y: 0, z: 0, w: 0 } } },
          } : {}),
        } : one.type === "path" && one.course.type === "points"
          ? { ...one, course: { ...one.course, points: [{ place: { x: direction, y: 0, z: 0 } }] } }
          : one),
      };
      const calls: unknown[] = [];
      const errors: string[] = [];
      trials.push({ height, direction, locked, calls, errors });
      const db = createDatabase();
      const compiler = new AutoMovieCompiler();
      try {
        const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
        const result = read(db, (context) => {
          const run = register(context);
          return compileStagingMotion({
            staging, continues: null, rig: () => ({ success: true, value: rig }),
            passes: {
              ...run,
              solvePose(unit, props) {
                const answer = run.solvePose(unit, props);
                calls.push(["pose", unit, props.second, props.side, speed(props.near), speed(answer.value.pose)]);
                return answer;
              },
              checkBase(unit, props) {
                const answer = run.checkBase(unit, props);
                calls.push(["check", unit, snapshot(props.pieces), answer.value?.violations.map(
                  ({ statement, worst, remains, of }) => [statement, of, worst, remains],
                )]);
                return answer;
              },
              joinPoses(props) {
                const answer = run.joinPoses(props);
                calls.push(["join", props.knots.map(({ second, before, after }) => [
                  second, speed(before), speed(after),
                ]), snapshot(props.base ?? []), snapshot(answer.value)]);
                return answer;
              },
              layApproach(unit, props) {
                const answer = run.layApproach(unit, props);
                calls.push(["approach", unit, props.targets.map(({ second, pose }) => [second, speed(pose)]),
                  snapshot(answer.value.pieces)]);
                return answer;
              },
              simulateLoose(unit, props) {
                const answer = run.simulateLoose(unit, props);
                calls.push(["loose", unit, props.start === "settled" ? null :
                  props.start.map(({ part, speeds }) => [part.body, speeds[0], speeds[1]]),
                  snapshot(answer.value.pieces), answer.value.events.map(({ kind, second }) => [kind, second])]);
                return answer;
              },
            },
          });
        });
        if (!result.success) errors.push(...result.errors.map((one) => one.reason));
        const added = compiler.replace([staging, rig]);
        if (!added.success) errors.push(...added.errors.map((one) => one.reason));
        const direct = compiler.staging.motion({ staging: staging.id });
        if (!direct.success) errors.push(...direct.errors.map((one) => one.reason));
        if (!direct.value || !result.value) {
          errors.push("Missing motion.");
          continue;
        }
        const motion = result.value.motion;
        if (direct.value.digest !== motion.digest) errors.push("Different public motion.");
        const play = AutoMovieKinematicsMotionPlaying.prepare({ motion });
        if (!play.success) errors.push(...play.errors.map((one) => one.reason));
        const before = motion.bodies[1]!.placements.find(({ interval }) => interval.end === 1);
        const after = motion.bodies[1]!.placements.find(({ interval }) => interval.start === 1);
        if (before?.type !== "held" || before.body !== 0 || after?.type !== "free")
          errors.push("Missing change of holder.");
        for (const [second, side] of [[1, "left"], [1, "right"], [1 + 1 / 960, "right"], [1.5, "right"], [2, "left"]] as const) {
          const sample = play.value.read({ second, side, rates: true });
          const [carrier, cargo] = sample.bodies;
          if (carrier?.type !== "present" || cargo?.type !== "present" || !carrier.velocities || !cargo.velocities) {
            errors.push(`Missing pose at ${second} ${side}.`);
            continue;
          }
          calls.push(["sample", second, side, sample.relations.length, carrier.velocities[0],
            ...cargo.frames, ...cargo.velocities]);
          if (second !== 1) continue;
          if (sample.relations.length !== (side === "left" ? 1 : 0)) errors.push("Wrong contact side.");
          if (Math.abs(cargo.frames[1]! - 1) > staging.tolerance.distance) errors.push("The contact penetrates or lifts.");
          if (Math.abs(cargo.frames[0]! - carrier.frames[0]!) > staging.tolerance.distance) errors.push("The cargo slips.");
          if (cargo.velocities.subarray(3).some((value) => value !== 0)) errors.push("The contact rotates.");
          if (link.mass.mass * Math.abs(carrier.velocities[0]! - cargo.velocities[0]!) > 0.02 * staging.tolerance.time)
            errors.push(`Unstated horizontal impulse on the ${side}.`);
        }
      } catch (error) {
        errors.push(String(error));
      } finally {
        db.close();
        compiler.close();
      }
    }
    assert.equal(trials.length, 8);
    assert.ok(trials.every((trial) => trial.errors.length === 0), JSON.stringify(trials));
  });

  test("a release preserves the carried velocity at the peak of an eased translation", (): void => {
    const { cubicValue, cubicRate, cubicAcceleration, locateCurvePiece } = AutoMovieGeometryCubicPieceOperations;
    const trials: {
      input: number[];
      release: boolean;
      lock: string;
      left?: number[];
      right?: number[];
      sound: boolean;
      findings: string[];
    }[] = [];
    for (const [mass, size, height, friction] of [
      [2, 0.1, 0.1, 0.5], [7, 0.1, 0.1, 0.5],
      [2, 0.2, 0.2, 0.5], [7, 0.2, 0.2, 0.5],
      [2, 0.2, 0.1, 0.5], [2, 0.2, 0, 0.5], [2, 0.2, 0.2, 0.1],
    ] as const) for (const direction of [1, -1]) for (const release of [true, false]) for (const lock of ["free", "opposed", "aligned"]) {
      const cube = blockRig("cargo", size, mass);
      const material = cube.materials!.map((entry) => ({ ...entry, friction }));
      const link = cube.links[0]!;
      assert.ok(link.mass);
      const rig = { ...cube, materials: material, links: [{ ...link, mass: { ...link.mass, centre: { x: 0, y: height, z: 0 } } }] };
      const base = carryStaging("transit", rig.id);
      const stage: IAutoMovieStaging = {
        ...base,
        bodies: base.bodies.map((body) => body.rig.type === "rig"
          ? { ...body, rig: { ...body.rig, materials: material } } : body),
        statements: base.statements.map((one) => one.type === "relation"
          ? {
              ...one, ...(lock === "free" ? {} : { hold: {} }),
              // The two site normals face each other. Coincident axes require an
              // extra half turn when the relation also fixes the orientation.
              b: lock === "aligned"
                ? { type: "offset", from: one.b, by: { position: origin.position, rotation: { x: 1, y: 0, z: 0, w: 0 } } }
                : one.b,
              during: release
                ? { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "mid" } }
                : one.during,
            }
          : one.type === "path" && one.course.type === "points"
            ? { ...one, course: { ...one.course, points: [{ place: { x: direction, y: 0, z: 0 } }] } }
            : one),
      };
      const compiler = new AutoMovieCompiler();
      try {
        const findings: string[] = [];
        const trial: (typeof trials)[number] = {
          input: [mass, size, height, friction, direction], release, lock, findings, sound: false,
        };
        trials.push(trial);
        const report = (source: string, errors: readonly {
          readonly kind: string;
          readonly producer: string;
          readonly segments: readonly (string | number)[];
          readonly reason: string;
        }[]) => {
          for (const { kind, producer, segments, reason } of errors)
            findings.push(`${source} ${producer} ${kind} ${segments.join("/")} ${reason}`);
        };
        const replaced = compiler.replace([stage, rig]);
        if (!replaced.success) report("replace", replaced.errors);
        const request = { staging: stage.id };
        const motion = compiler.staging.motion(request);
        const reader = compiler.staging.prepareLoads(request);
        if (!motion.success) report("motion", motion.errors);
        if (!reader.success) report("reader", reader.errors);
        if (motion.warnings) report("motion warning", motion.warnings);
        if (reader.warnings) report("reader warning", reader.warnings);
        const drawn = motion.value;
        const loads = reader.value;
        if (drawn === null) {
          findings.push("No motion.");
          continue;
        }
        if (loads === null) findings.push("No reader.");
        const play = AutoMovieKinematicsMotionPlaying.prepare({ motion: drawn });
        if (!play.success) report("play", play.errors);
        const observe = (side: "left" | "right") => {
          const time = { second: 1, side };
          const sample = play.value.read({ ...time, rates: true });
          const local = drawn.bodies.map((body) => {
            const placement = body.placements.find(({ interval }) => side === "left"
              ? interval.start < 1 && 1 <= interval.end : interval.start <= 1 && 1 < interval.end);
            assert.ok(placement);
            const curve = drawn.curves[placement.place]!;
            const attitude = drawn.curves[placement.attitude]!;
            const spin = attitude.coefficients.reduce((peak, value, i) =>
              i % 4 === 0 ? peak : Math.max(peak, Math.abs(value)), 0);
            const at = locateCurvePiece(curve.times, 1, side, curve.repeats?.count ?? 1);
            const offset = 4 * curve.width * at.piece;
            const value = (axis: number) => cubicValue(curve.coefficients, offset + 4 * axis, at.seconds);
            const rate = (axis: number) => at.outside ? 0 : cubicRate(curve.coefficients, offset + 4 * axis, at.seconds);
            const bend = (axis: number) => at.outside ? 0 : cubicAcceleration(curve.coefficients, offset + 4 * axis, at.seconds);
            return {
              spin, owner: placement.type === "held" ? placement.body : -1,
              span: [curve.times[at.piece]!, curve.times[at.piece + 1]!],
              x: value(0), vx: rate(0), ax: bend(0), ay: bend(1),
            };
          });
          const parent = local[0]!;
          const own = local[1]!;
          const carrier = own.owner === 0 ? parent : undefined;
          const ax = own.ax + (carrier?.ax ?? 0);
          const ay = own.ay + (carrier?.ay ?? 0);
          const cargo = sample.bodies[1]!;
          assert.ok(cargo.type === "present" && cargo.velocities !== null);
          // The carrier never turns. Only a placement in its frame adds the carrier velocity.
          const placed = Math.abs(cargo.frames[0]! - (own.x + (carrier?.x ?? 0))) <= Number.EPSILON &&
            Math.abs(cargo.velocities[0]! - (own.vx + (carrier?.vx ?? 0))) <= Number.EPSILON;
          const turning = cargo.velocities.subarray(3).reduce((largest, rate) =>
            Math.max(largest, Math.abs(rate)), 0);
          const load = loads?.read(time)[0];
          if (load?.type === "unknown") findings.push(`${side} ${load.missing}`);
          const rightOfRelease = release && side === "right";
          const sound = rightOfRelease ? load === null : load?.type === "loaded" &&
            Math.abs(load.force.y - mass * 9.81) < 0.02 &&
            Math.abs(load.point.y - 1) < 0.001 && Math.abs(mass * ax) < 0.02;
          return {
            sound: sound && placed && parent.spin === 0 && own.spin === 0 && turning === 0,
            vx: cargo.velocities[0]!,
            values: [own.owner, ...parent.span, parent.x, parent.vx, parent.ax,
              ...own.span, own.x, own.vx, own.ax, ax, ay, friction * (9.81 + ay), height * mass * ax,
              parent.spin, own.spin, turning, cargo.frames[0]!, cargo.velocities[0]!, sample.relations.length,
              ...(load?.type === "loaded" ? [load.force.x, load.force.y, load.point.y] : [load === null ? 0 : -1])],
          };
        };
        const record = (side: "left" | "right") => {
          try {
            const one = observe(side);
            trial[side] = one.values;
            return one;
          } catch (error) {
            findings.push(`${side} ${String(error)}`);
            return undefined;
          }
        };
        const left = record("left");
        const right = record("right");
        // Facing normals lay the box upside down, 2 * size deep in its carrier. The release
        // sets it free there, which is a conflict even though nothing pushes it at once.
        const told = (errors: readonly {
          readonly kind: string;
          readonly segments: readonly (string | number)[];
          readonly value: unknown;
        }[]): boolean => {
          if (!release || lock !== "opposed") return errors.length === 0;
          const [error] = errors;
          const overlap = error?.value;
          return errors.length === 1 && error!.kind === "conflict" && error!.segments.join("/") === "bodies/1" &&
            Array.isArray(overlap) && overlap[0] === 1 && Math.abs(overlap[1] - 2 * size) < stage.tolerance.distance;
        };
        // Across the clock tolerance, a 0.02 N force residual contributes at most this impulse.
        trial.sound = replaced.success && play.success &&
          told(motion.success ? [] : motion.errors) && told(reader.success ? [] : reader.errors) &&
          left?.sound === true && right?.sound === true &&
          mass * Math.abs(left.vx - right.vx) <= 0.02 * stage.tolerance.time;
      } catch (error) {
        trials.at(-1)!.findings.push(String(error));
      } finally {
        compiler.close();
      }
    }
    assert.equal(trials.length, 84);
    assert.ok(trials.every(({ sound }) => sound), JSON.stringify(trials));
  });

  test("a point carries a translating mass only when the force line passes through it", (): void => {
    const faults: string[] = [];
    const { locateCurvePiece, cubicAcceleration } = AutoMovieGeometryCubicPieceOperations;
    const samples = [
      [0, "right"], [0.5, "right"], [23 / 24, "right"], [59 / 60, "left"], [1, "left"],
    ] as const;
    for (const mass of [2, 7]) for (const size of [0.1, 0.2]) {
      const original = blockRig("cargo", size, mass);
      const block = original.links[0]!;
      assert.ok(block.mass);
      const centred = { ...original, links: [{ ...block, mass: { ...block.mass, centre: origin.position } }] };
      for (const [distance, rig] of [[0, original], [1, original], [-1, original], [1, centred]] as const) {
        const base = carryStaging("transit", rig.id);
        const stage: IAutoMovieStaging = {
          ...base,
          statements: base.statements.filter((one) => distance !== 0 || one.type !== "path")
            .map((one) => one.type === "relation"
              ? { ...one, during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "mid" } } }
              : one.type === "path" && one.course.type === "points"
                ? { ...one, course: { ...one.course, points: [{ place: { x: distance, y: 0, z: 0 } }] } }
                : one),
        };
        const compiler = new AutoMovieCompiler();
        try {
          assert.ok(compiler.replace([stage, rig]).success);
          const request = { staging: stage.id };
          const motion = compiler.staging.motion(request);
          const reader = compiler.staging.prepareLoads(request);
          assert.ok(motion.success && reader.success);
          const player = AutoMovieKinematicsMotionPlaying.prepare({ motion: motion.value });
          assert.ok(player.success);
          const height = rig.links[0]!.mass!.centre.y;
          for (const [second, side] of samples) {
            const sample = player.value.read({ second, side, rates: true });
            const cargo = sample.bodies[1]!;
            assert.ok(cargo.type === "present" && cargo.velocities !== null);
            // No angular velocity or angular acceleration can absorb a moment.
            assert.ok(cargo.velocities.subarray(3).every((speed) => speed === 0));
            let ax: number = 0;
            for (const body of motion.value.bodies) {
              const placement = body.placements.find(({ interval }) =>
                side === "left" ? interval.start < second && second <= interval.end
                  : interval.start <= second && second < interval.end);
              assert.ok(placement);
              const attitude = motion.value.curves[placement.attitude]!;
              assert.ok(attitude.coefficients.every((coefficient, index) => index % 4 === 0 || coefficient === 0));
              const curve = motion.value.curves[placement.place]!;
              const at = locateCurvePiece(curve.times, second, side, curve.repeats?.count ?? 1);
              if (!at.outside) ax += cubicAcceleration(curve.coefficients, 4 * curve.width * at.piece, at.seconds);
            }
            const loads: readonly (IAutoMovieStagedLoad | null)[] = reader.value.read({ second, side });
            const direct = compiler.staging.loads({ ...request, second, side });
            assert.ok(direct.success);
            assert.deepEqual(direct.value, loads);
            // At peak speed the eased path has zero acceleration. While it speeds up,
            // the unbalanced moment is h m a. Moving the mass to the point removes it.
            const accelerating = distance !== 0 && second > 0 && second < 1;
            if (accelerating) assert.ok(distance * ax > 0);
            const load = loads[0];
            const expected = accelerating && height > 0 ? "unknown" : "loaded";
            if (load?.type !== expected || loads.length !== 1)
              faults.push(JSON.stringify({ mass, height, distance, second, side, ax, moment: height * mass * ax, expected, loads }));
            else if (load.type === "loaded") {
              assert.ok(Math.abs(load.force.y - mass * 9.81) < 0.02);
              assert.ok(Math.abs(load.force.x - mass * ax) < 0.02);
              assert.ok(Math.abs(load.point.y - 1) < 0.001);
            } else assert.equal(load.missing, "contacts that can bear what relation stands holds");
          }
          assert.deepEqual(reader.value.read({ second: 1, side: "right" }), [null]);
        } finally {
          compiler.close();
        }
      }
    }
    assert.deepEqual(faults, []);
  });

  test("the load plan follows its rig across a release, independent of read order and report edits", (): void => {
    const initial = blockRig("cargo", 0.1, 2);
    const base = carryStaging("transit", initial.id);
    const stage: IAutoMovieStaging = {
      ...base,
      statements: base.statements.map((statement) => statement.type === "relation"
        ? { ...statement, during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "mid" } } }
        : statement),
    };
    const request = { staging: stage.id };
    const events: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        events.push(`${type} ${name}`);
      },
    });
    const work = (name: string, type = "execute"): number =>
      events.filter((event) => event === `${type} stagingCompilation.${name}`).length;
    const preparations = (): number[] => [work("played"), work("loadReader"), work("report")];
    const times = [
      [2, "left"], [1 + 1 / 60, "left"], [1, "right"], [1, "left"],
      [23 / 24, "right"], [0, "right"], [1, "left"], [1 + 1 / 24, "right"],
      [59 / 60, "left"], [1, "right"], [0.5, "right"], [0, "left"],
      [2, "right"], [-1, "right"], [3, "left"],
    ] as const;
    // Each direct answer is independent of the previous time and the live session.
    const reference = (rig: IAutoMovieRig) => {
      const fresh = new AutoMovieCompiler({ capacity: 0 });
      try {
        assert.ok(fresh.replace(structuredClone([stage, rig])).success);
        return times.map(([second, side]) => {
          const result = fresh.staging.loads({ ...request, second, side });
          assert.ok(result.success);
          return result;
        });
      } finally {
        fresh.close();
      }
    };
    try {
      assert.ok(compiler.replace([initial, stage]).success);
      assert.deepEqual(preparations(), [0, 0, 0]);
      const first = compiler.staging.prepareLoads(request);
      assert.ok(first.success);
      assert.deepEqual(preparations(), [1, 1, 0]);
      const before = reference(initial);
      assert.deepEqual(first.warnings, before[0]!.warnings);
      assert.ok(compiler.replace([structuredClone(stage), structuredClone(initial), ball]).success);
      const clone = compiler.staging.prepareLoads(structuredClone(request));
      assert.ok(clone.success);
      assert.ok(compiler.update({ ...stage, report: ["corrections"] }).success);
      const reviewed = compiler.staging.prepareLoads({ ...request, demand: { report: true } });
      assert.ok(reviewed.success);
      assert.deepEqual(preparations(), [1, 1, 0]);
      assert.equal(work("loadReader", "reuse"), 2);

      const edited = blockRig(initial.id, 0.2, 7);
      assert.ok(compiler.update(edited).success);
      assert.deepEqual(preparations(), [1, 1, 0]);
      const next = compiler.staging.prepareLoads(request);
      assert.ok(next.success);
      assert.deepEqual(preparations(), [2, 2, 0]);
      const after = reference(edited);
      assert.deepEqual(next.warnings, after[0]!.warnings);
      const sample = (): void => {
        const start = events.length;
        for (const [i, [second, side]] of times.entries()) {
          const time = { second, side };
          assert.deepEqual(first.value.read(time), before[i]!.value);
          assert.deepEqual(next.value.read(time), after[i]!.value);
          assert.deepEqual(clone.value.read(time), before[i]!.value);
          assert.deepEqual(reviewed.value.read(time), before[i]!.value);
        }
        assert.equal(events.length, start);
      };
      sample();
      const misses: string[] = [];
      for (const [i, [second, side]] of times.entries()) {
        const direct = compiler.staging.loads({ ...request, second, side });
        assert.deepEqual(direct, after[i]);
        for (const [result, mass] of [[before[i]!, 2], [after[i]!, 7]] as const) {
          if (second > 0 && second < 1) {
            // The mass lies h above its point, which cannot take the moment h m a of the acceleration.
            const [load] = result.value;
            if (result.value.length === 1 && load?.type === "unknown" &&
              load.missing === "contacts that can bear what relation stands holds") continue;
          } else if ((second === 0 && side === "right") || (second === 1 && side === "left")) {
            const [load] = result.value;
            if (load?.type === "loaded" && Math.abs(load.force.y - mass * 9.81) < 0.02 && Math.abs(load.point.y - 1) < 0.001)
              continue;
          } else if (result.value.length === 1 && result.value[0] === null) continue;
          misses.push(JSON.stringify({ second, side, mass, loads: result.value }));
        }
      }
      assert.equal(work("loadReader", "reuse"), 2 + times.length);
      assert.deepEqual(preparations(), [2, 2, 0]);
      assert.ok(compiler.update(structuredClone(initial)).success);
      for (const [i, [second, side]] of times.entries())
        assert.deepEqual(compiler.staging.loads({ ...request, second, side }), before[i]);
      assert.deepEqual(preparations(), [3, 3, 0]);
      compiler.close();
      sample();
      assert.deepEqual(misses, []);
    } finally {
      compiler.close();
    }
  });

  test("prepared load reader and pinned snapshot survive mass edits and eviction while live loads reflect the edit on both sides of a boundary (Item 13)", (): void => {
    const compiler = new AutoMovieCompiler({ capacity: 1 });
    try {
      const stage = carryStaging("carry-stage", "above-rig");
      assert.ok(compiler.replace([blockRig("above-rig", 0.1, 2), stage]).success);
      const compiled = compiler.staging.compile({ staging: stage.id });
      assert.ok(compiled.value);
      const kept = structuredClone(compiled);

      const reader = compiler.staging.prepareLoads({ staging: "carry-stage" });
      assert.ok(reader.success);
      const pinned = compiler.pin();
      const oldLeft = reader.value.read({ second: 1, side: "left" });
      const oldRight = reader.value.read({ second: 1, side: "right" });
      const pinnedBefore = pinned.staging.loads({ staging: "carry-stage", second: 1, side: "right" });
      assert.ok(pinnedBefore.success);
      const oldLoad = oldRight[0];
      assert.ok(oldLoad?.type === "loaded");
      const oldForce: number = Math.abs(oldLoad.force.y);
      assert.ok(oldForce > 10);
      assert.ok(Math.abs(oldLoad.force.y - 2 * 9.81) < 0.02);
      assert.ok(Math.abs(oldLoad.point.y - 1) < 0.001);

      // Update mass from 2 kg -> 20 kg; capacity: 1 forces eviction after every request.
      assert.ok(compiler.replace([blockRig("above-rig", 0.1, 20), stage]).success);
      const liveLeft = compiler.staging.loads({ staging: "carry-stage", second: 1, side: "left" });
      const liveRight = compiler.staging.loads({ staging: "carry-stage", second: 1, side: "right" });
      assert.ok(liveLeft.success && liveRight.success);
      const newLeftLoad = liveLeft.value[0];
      const newRightLoad = liveRight.value[0];
      assert.ok(newLeftLoad?.type === "loaded" && newRightLoad?.type === "loaded");
      const newLeftForce: number = Math.abs(newLeftLoad.force.y);
      const newRightForce: number = Math.abs(newRightLoad.force.y);
      assert.ok(newLeftForce > oldForce * 5, `expected ~10x force on left, got ${newLeftForce} vs ${oldForce}`);
      assert.ok(newRightForce > oldForce * 5, `expected ~10x force on right, got ${newRightForce} vs ${oldForce}`);

      // Prepared load reader and pinned snapshot remain unchanged after edit + eviction.
      assert.deepEqual(reader.value.read({ second: 1, side: "left" }), oldLeft);
      assert.deepEqual(reader.value.read({ second: 1, side: "right" }), oldRight);
      assert.deepEqual(pinned.staging.loads({ staging: "carry-stage", second: 1, side: "right" }), pinnedBefore);

      // Releasing pin makes subsequent pinned reads stale without affecting the detached prepared reader.
      pinned.release();
      const staleRead = pinned.staging.loads({ staging: "carry-stage", second: 1, side: "right" });
      assert.ok(!staleRead.success);
      assert.equal(staleRead.errors[0]?.kind, "stale");
      assert.deepEqual(reader.value.read({ second: 1, side: "right" }), oldRight);
      compiler.close();
      assert.deepEqual(reader.value.read({ second: 1, side: "left" }), oldLeft);
      assert.deepEqual(reader.value.read({ second: 1, side: "right" }), oldRight);
      assert.deepEqual(kept, compiled);
      assert.ok(kept.value);
      const { motion } = kept.value;
      assert.deepEqual(motion.interval, { start: 0, end: 2 });
      assert.deepEqual(motion.instants.map(({ statement, second }) =>
        [statement.path, statement.passes, second]), [
        [["start"], [], 0], [["mid"], [], 1], [["stop"], [], 2],
      ]);
      let previous: number = motion.interval.start;
      for (const event of motion.events) {
        assert.ok(event.second >= previous && event.second <= motion.interval.end);
        assert.ok(event.bodies instanceof Int32Array);
        previous = event.second;
      }
      const index = motion.events.findIndex(({ kind, statement }) =>
        kind === "begin" && statement.path.join("/") === "stands");
      const begin = motion.events[index];
      assert.ok(begin);
      assert.deepEqual([begin.statement.passes, begin.second, begin.relation], [[], 0, 0]);
      assert.deepEqual([...begin.bodies], [0, 1]);
      begin.bodies.fill(-1);
      assert.deepEqual([...compiled.value.motion.events[index]!.bodies], [0, 1]);
    } finally {
      compiler.close();
    }
  });

  test("preserves authored staging.report across public update/inline/keep/untested without re-running motion solving (Round 2 P0 #2)", async (): Promise<void> => {
    const at = (id: string): { readonly type: "instant"; readonly id: string } => ({ type: "instant", id });
    const hingedRig: IAutoMovieRig = {
      type: "rig",
      id: "hinged-report",
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        { id: "base", mass: null, solids: [] },
        {
          id: "arm",
          mass: { mass: 2, centre: { x: 0.3, y: 0, z: 0 }, moments: { x: 0.01, y: 0.05, z: 0.05 }, products: { x: 0, y: 0, z: 0 } },
          solids: [{ kind: "box", id: "bar", material: "steel", halfExtents: { x: 0.3, y: 0.04, z: 0.04 }, transform: { position: { x: 0.3, y: 0, z: 0 }, rotation: still } }],
        },
      ],
      joints: [{
        id: "hinge",
        parent: "base",
        child: "arm",
        frame: origin,
        motion: {
          type: "axes",
          axes: [{ id: "lift", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }],
        },
      }],
    };
    const makeStage = (report?: readonly ("corrections" | "comfort" | "removed")[]): IAutoMovieStaging => ({
      type: "staging",
      id: "report-stage",
      ...(report === undefined ? {} : { report }),
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: at("stop"),
      bodies: [{ id: "arm", rig: hingedRig, fixed: true, start: { in: { type: "world" }, place: origin } }],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "mid", at: { type: "second", second: 1 } },
        { type: "instant", id: "stop", at: { type: "second", second: 2 } },
        {
          type: "base",
          id: "flat",
          body: "arm",
          during: { type: "interval", from: at("start"), to: at("stop") },
          pace: { type: "eased" },
          keys: [
            { at: at("start"), values: [{ of: "hinge", axis: "lift", value: 0 }] },
            { at: at("stop"), values: [{ of: "hinge", axis: "lift", value: 0 }] },
          ],
        },
        {
          type: "goal",
          id: "lift",
          when: { type: "moment", at: at("mid") },
          aim: {
            type: "measure",
            measure: { type: "coordinate", coordinate: { body: "arm", of: "hinge", axis: "lift" } },
            within: { least: 40, most: 40 },
          },
        },
      ],
    });

    const oracle = (stage: IAutoMovieStaging) => {
      const db = createDatabase();
      try {
        const direct = AutoMovieCompilerStagingCompilation.install({
          records: AutoMovieCompilerRecording.create({ registry: db }),
          rig: () => assert.fail("inline rig"),
        });
        const res = read(db, (context) => direct(context, { staging: stage }));
        assert.ok(res.success);
        // Normalize absent `location: undefined` on unlocated statements to match public `locateCompilation`.
        return {
          ...res.value,
          report: {
            ...res.value.report,
            statements: res.value.report.statements.map(({ location, ...rest }) =>
              location === undefined ? rest : { ...rest, location },
            ),
          },
        };
      } finally {
        db.close();
      }
    };

    const executed: string[] = [];
    const compiler = new AutoMovieCompiler({
      identity: () => ({
        productionDigest: "p",
        compilerDigest: "r2-p0-2",
        runtime: "r",
        platform: "p",
        architecture: "a",
      }),
      observe(event) {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    const storage = createStorage();
    try {
      // 1. Absent report -> `asked: []`, `corrections: null`, `comfort: null`.
      assert.ok(compiler.replace([makeStage()]).success);
      const pinAbsent = compiler.pin();
      const absent = compiler.staging.compile({ staging: "report-stage" });
      assert.ok(absent.success);
      assert.deepEqual(absent.value.report.asked, []);
      assert.equal(absent.value.report.corrections, null);
      assert.equal(absent.value.report.comfort, null);
      assert.deepEqual(absent.value, oracle(makeStage()));
      const motionDigest0: string = absent.value.motion.digest;

      // 2. Update to `report: ["corrections", "comfort"]`: ZERO extra played/pose/approach/motion solves, 1 report compute, matches oracle!
      executed.splice(0);
      assert.ok(compiler.update(makeStage(["corrections", "comfort"])).success);
      const requested = compiler.staging.compile({ staging: "report-stage" });
      assert.ok(requested.success);
      assert.equal(requested.value.motion.digest, motionDigest0);
      assert.deepEqual(requested.value.report.asked, ["corrections", "comfort"]);
      assert.ok(requested.value.report.corrections !== null && requested.value.report.corrections.length > 0);
      assert.ok(requested.value.report.comfort !== null);
      assert.deepEqual(requested.value, oracle(makeStage(["corrections", "comfort"])));
      assert.equal(executed.filter((n) => n === "stagingCompilation.played").length, 0);
      assert.equal(executed.filter((n) => n === "stagingCompilation.pose").length, 0);
      assert.equal(executed.filter((n) => n === "stagingCompilation.approach").length, 0);
      assert.equal(executed.filter((n) => n === "stagingCompilation.motion").length, 0);
      assert.equal(executed.filter((n) => n === "stagingCompilation.report").length, 1);

      // Untested (`demand: { report: false }`) also reflects authored `report.asked`.
      const untestedRes = compiler.staging.compile({ staging: "report-stage", demand: { report: false } });
      assert.ok(untestedRes.success);
      assert.deepEqual(untestedRes.value.report.asked, ["corrections", "comfort"]);

      // Old pin still reports absent `asked: []`.
      const pinnedRes = pinAbsent.staging.compile({ staging: "report-stage" });
      assert.ok(pinnedRes.success);
      assert.deepEqual(pinnedRes.value.report.asked, []);
      pinAbsent.release();

      // Inline staging with `report: ["corrections", "comfort"]` matches oracle too.
      const inlineReq = compiler.staging.compile({ staging: makeStage(["corrections", "comfort"]) });
      assert.ok(inlineReq.success);
      assert.deepEqual(inlineReq.value.report.asked, ["corrections", "comfort"]);
      assert.ok(inlineReq.value.report.corrections !== null);

      // 3. Persistent `keep`: stores requested report, restores on identical input, rebuilds when report returns to absent.
      const k1 = await compiler.staging.keep({ staging: "report-stage" }, storage);
      assert.ok(k1.success && k1.value.type === "rebuilt");
      assert.deepEqual(k1.value.compilation.report.asked, ["corrections", "comfort"]);
      const k2 = await compiler.staging.keep({ staging: "report-stage" }, storage);
      assert.ok(k2.success && k2.value.type === "restored");
      assert.deepEqual(k2.value.compilation.report.asked, ["corrections", "comfort"]);

      executed.splice(0);
      assert.ok(compiler.update(makeStage()).success);
      const backAbsent = compiler.staging.compile({ staging: "report-stage" });
      assert.ok(backAbsent.success);
      assert.deepEqual(backAbsent.value.report.asked, []);
      assert.equal(backAbsent.value.report.corrections, null);
      assert.equal(backAbsent.value.motion.digest, motionDigest0);
      assert.equal(executed.filter((n) => n === "stagingCompilation.played").length, 0);
      const k3 = await compiler.staging.keep({ staging: "report-stage" }, storage);
      assert.ok(k3.success && k3.value.type === "rebuilt");
      assert.deepEqual(k3.value.compilation.report.asked, []);
    } finally {
      compiler.close();
    }
  });
});
