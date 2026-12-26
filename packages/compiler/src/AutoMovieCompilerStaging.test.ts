import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "./AutoMovieCompiler";
import { AutoMovieCompilerStaging } from "./AutoMovieCompilerStaging";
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
