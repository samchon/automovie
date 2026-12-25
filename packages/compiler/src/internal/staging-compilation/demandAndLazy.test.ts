import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerRigReading } from "../../services/AutoMovieCompilerRigReading";
import { createDatabase } from "../records/createDatabase";
import { createSession } from "../session/createSession";
import { productionServices } from "../session/productionServices";
import { createBarrierStaging } from "../test/createBarrierStaging";
import { read } from "../test/read";
import { createCartRig } from "../test/trial/createCartRig";
import { registerPasses } from "./registerPasses";
import { resolveDemand } from "./resolveDemand";
import { stagingNeedsDrawn } from "./stagingNeedsDrawn";

const still = { x: 0, y: 0, z: 0, w: 1 };

const crate: IAutoMovieModelDeclaration = {
  type: "model",
  id: "crate",
  name: "Crate",
  draw: { family: "crate", units: {} },
  physics: { material: "wood" },
  parts: [{ id: "block", mass: 2, shape: { type: "box", width: 0.2, height: 0.4, depth: 0.6 } }],
  connections: [{ parent: { part: null, offset: { y: 1 } }, child: { part: "block" } }],
};

const ball: IAutoMovieRig = {
  type: "rig",
  id: "ball",
  links: [{
    id: "ball",
    mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: { x: 0, y: 0, z: 0 } },
    solids: [],
  }],
};

const falls = (id: string, endSecond: number = 4): IAutoMovieStaging => ({
  type: "staging",
  id,
  tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
  gravity: { x: 0, y: -9.81, z: 0 },
  clearance: null,
  end: { type: "instant", id: "stop" },
  bodies: [{
    id: "ball",
    rig: { type: "reference", target: "rig", id: "ball" },
    start: { in: { type: "world" }, place: { position: { x: 0, y: 5, z: 0 }, rotation: still } },
  }],
  statements: [{ type: "instant", id: "stop", at: { type: "second", second: endSecond } }],
});

describe("Demand-driven pruning, lazy report, lazy drawn and prepared loads", (): void => {
  test("staging.motion and prepareLoads skip reportStaging and match loads() while sharing one played motion with lazy staging.report", (): void => {
    const executed: string[] = [];
    const takeExecuted = (): string[] => executed.splice(0);
    const compiler = new AutoMovieCompiler({
      observe(event) {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    try {
      assert.ok(compiler.replace([createBarrierStaging({ angle: 40, end: 4 })]).success);

      // Motion-only compile skips reportStaging and ephemeral check/clearance recording.
      const motion = compiler.staging.motion({ staging: "barrier" });
      assert.ok(motion.success);
      const motionRuns = takeExecuted();
      assert.ok(!motionRuns.includes("stagingCompilation.report"));
      assert.ok(!motionRuns.includes("stagingCompilation.check"));
      assert.ok(!motionRuns.includes("stagingCompilation.clearances"));

      // Prepared load reader reuses the played motion without re-solving or reporting.
      const prepared = compiler.staging.prepareLoads({ staging: "barrier" });
      assert.ok(prepared.success);
      const prepareRuns = takeExecuted();
      assert.ok(!prepareRuns.includes("stagingCompilation.played"));
      assert.ok(!prepareRuns.includes("stagingCompilation.report"));

      const at0 = prepared.value.read({ second: 0.5, side: "right" });
      const at1 = prepared.value.read({ second: 1.5, side: "right" });
      assert.ok(Array.isArray(at0) && Array.isArray(at1));
      assert.deepEqual(takeExecuted(), []);

      // Repeated direct loads() timestamps match prepared reader output and reuse cached reader.
      const direct0 = compiler.staging.loads({ staging: "barrier", second: 0.5, side: "right" });
      const direct1 = compiler.staging.loads({ staging: "barrier", second: 1.5, side: "right" });
      assert.ok(direct0.success && direct1.success);
      assert.deepEqual(direct0.value, at0);
      assert.deepEqual(direct1.value, at1);
      const loadRuns = takeExecuted();
      assert.ok(!loadRuns.includes("stagingCompilation.played"));
      assert.ok(!loadRuns.includes("stagingCompilation.report"));

      // Lazy staging.report now computes the report while reusing the already-played motion.
      const report = compiler.staging.report({ staging: "barrier" });
      assert.ok(report.success);
      assert.equal(report.value.motion, motion.value.digest);
      const reportRuns = takeExecuted();
      assert.ok(reportRuns.includes("stagingCompilation.report"));
      assert.ok(!reportRuns.includes("stagingCompilation.played"));
    } finally {
      compiler.close();
    }
  });

  test("demand.horizon produces a full checked motion with digest and pose parity over the overlap", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.replace([ball, falls("falls", 4)]).success);
      const full = compiler.staging.motion({ staging: "falls" });
      const capped = compiler.staging.motion({
        staging: "falls",
        demand: { horizon: 1.5 },
      });
      assert.ok(full.success && capped.success);
      assert.equal(capped.value.interval.start, 0);
      assert.equal(capped.value.interval.end, 1.5);
      assert.ok(capped.value.digest.length > 0);
      const fullPlayer = AutoMovieKinematicsMotionPlaying.prepare({ motion: full.value });
      const cappedPlayer = AutoMovieKinematicsMotionPlaying.prepare({ motion: capped.value });
      assert.ok(fullPlayer.success && cappedPlayer.success);
      assert.deepEqual(
        cappedPlayer.value.read({ second: 1.0 }).bodies,
        fullPlayer.value.read({ second: 1.0 }).bodies,
      );
    } finally {
      compiler.close();
    }
  });

  test("demand.outputs and demand.tolerance prune unread bodies and never narrow below declared tolerance", (): void => {
    const base = falls("two-balls", 2);
    const twoBalls: IAutoMovieStaging = {
      ...base,
      bodies: [
        ...base.bodies,
        {
          id: "second",
          rig: { type: "reference", target: "rig", id: "ball" },
          start: { in: { type: "world" }, place: { position: { x: 2, y: 5, z: 0 }, rotation: still } },
        },
      ],
    };
    const relaxed = resolveDemand({
      tolerance: { distance: 0.01, angle: 0.01, time: 0.005 },
    }).applyToStaging(twoBalls);
    assert.deepEqual(relaxed.tolerance, { distance: 0.01, angle: 0.1, time: 0.005 });

    const compiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.replace([ball, twoBalls]).success);
      const narrowed = compiler.staging.motion({
        staging: "two-balls",
        demand: { outputs: [{ body: "ball" }], tolerance: { distance: 0.01 } },
      });
      assert.ok(narrowed.success);
      assert.ok(narrowed.value.digest.length > 0);
    } finally {
      compiler.close();
    }
  });

  test("an unaltered path body stays met in reportPlayed even when another body is corrected", (): void => {
    const at = (id: string): { readonly type: "instant"; readonly id: string } => ({
      type: "instant",
      id,
    });
    const mixed: IAutoMovieStaging = {
      type: "staging",
      id: "mixed-path",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: at("stop"),
      bodies: [
        {
          id: "mover",
          rig: ball,
          fixed: true,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
        },
        {
          id: "hinged",
          rig: createBarrierStaging().bodies[1]!.rig,
          fixed: true,
          start: { in: { type: "world" }, place: { position: { x: 4, y: 0, z: 0 }, rotation: still } },
        },
      ],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "mid", at: { type: "second", second: 1 } },
        { type: "instant", id: "stop", at: { type: "second", second: 2 } },
        {
          type: "path",
          id: "slide",
          during: { type: "interval", from: at("start"), to: at("stop") },
          pace: { type: "eased" },
          course: {
            type: "points",
            frame: { type: "body", body: "mover" },
            in: { type: "world" },
            points: [{ place: { x: 1, y: 0, z: 0 } }],
            attitude: { type: "free" },
          },
        },
        {
          type: "base",
          id: "hold-flat",
          body: "hinged",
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
            measure: { type: "coordinate", coordinate: { body: "hinged", of: "hinge", axis: "lift" } },
            within: { least: 45, most: 45 },
          },
        },
      ],
    };
    const compiler = new AutoMovieCompiler();
    try {
      const compiled = compiler.staging.compile({ staging: mixed });
      assert.ok(compiled.success);
      const slideReport = compiled.value.report.statements.find(
        ({ statement }) => statement.path[0] === "slide",
      );
      assert.ok(slideReport !== undefined);
      assert.ok(
        slideReport.answers.length > 0 &&
          slideReport.answers.every(({ outcome }) => outcome.type === "met"),
      );
    } finally {
      compiler.close();
    }
  });

  test("rigReading.drawn is skipped when options.drawn is false and stagingNeedsDrawn detects clearance reads", (): void => {
    const made: string[] = [];
    const session = createSession({}, productionServices);
    try {
      const records = AutoMovieCompilerRecording.create({ registry: session.database });
      const readRig = AutoMovieCompilerRigReading.install({
        records: {
          record: (definition) => records.record({
            ...definition,
            compute(context, input) {
              made.push(definition.name);
              return definition.compute(context, input);
            },
          }),
        },
      });
      assert.ok(session.database.submit("", [crate]).success);
      const withoutDrawn = session.open("").run({}, (context) => ({
        success: true,
        value: readRig(context, { type: "reference", target: "model", id: "crate" }, { drawn: false }),
      }));
      assert.ok(withoutDrawn.success && withoutDrawn.value.success);
      assert.equal(withoutDrawn.value.value.links[0]!.drawn, undefined);
      assert.ok(!made.includes("rigReading.drawn"));

      const withDrawn = session.open("").run({}, (context) => ({
        success: true,
        value: readRig(context, { type: "reference", target: "model", id: "crate" }, { drawn: true }),
      }));
      assert.ok(withDrawn.success && withDrawn.value.success);
      assert.ok(typeof withDrawn.value.value.links[0]!.drawn === "number");
      assert.ok(made.includes("rigReading.drawn"));
    } finally {
      session.database.close();
    }

    const base = falls("plain");
    assert.equal(stagingNeedsDrawn(base), false);
    assert.equal(
      stagingNeedsDrawn({ ...base, clearance: { margin: 0.01 } }),
      true,
    );
  });

  test("canonical rig admission and surface BVH caches share across keep masks without colliding mended and valid rigs", (): void => {
    const executed: string[] = [];
    const db = createDatabase({
      observe(event) {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    try {
      const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
      const cart = createCartRig("cart", [{ id: "rear" }, { id: "front" }]);
      const coupledValid: IAutoMovieRig = {
        type: "rig",
        id: "gears",
        links: [
          { id: "root", mass: null, solids: [] },
          { id: "lead", mass: null, solids: [] },
          { id: "follow", mass: { mass: 0, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } }, solids: [] },
        ],
        joints: [
          {
            id: "jLead",
            parent: "root",
            child: "lead",
            frame: { position: { x: 0, y: 0, z: 0 }, rotation: still },
            motion: { type: "axes", axes: [{ id: "a", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -45, most: 45 }, rest: 0 }] },
          },
          {
            id: "jFollow",
            parent: "lead",
            child: "follow",
            frame: { position: { x: 1, y: 0, z: 0 }, rotation: still },
            motion: { type: "axes", axes: [{ id: "b", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }] },
          },
        ],
        couplings: [{
          type: "sum",
          id: "c",
          range: { least: 0, most: 0 },
          terms: [
            { coordinate: { of: "jLead", axis: "a" }, factor: 1 },
            { coordinate: { of: "jFollow", axis: "b" }, factor: -1 },
          ],
        }],
      };
      // Same mended rig, but with an inverted range that must report an error on admission.
      const coupledInvalid: IAutoMovieRig = {
        ...coupledValid,
        joints: [
          {
            ...coupledValid.joints![0]!,
            motion: { type: "axes", axes: [{ id: "a", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: 45, most: -45 }, rest: 0 }] },
          },
          coupledValid.joints![1]!,
        ],
      };
      const result = read(db, (context) => {
        const passes = register(context);
        const first = passes.admitRig("stageA/cart1", { rig: cart, keep: ["rear"] });
        const second = passes.admitRig("stageB/cart2", { rig: cart, keep: ["front"] });
        assert.ok(first.success && second.success);
        const stage = passes.prepareSurfaces({
          bodies: [
            { id: "a", rig: first.value },
            { id: "b", rig: second.value },
          ],
        });
        const cleanAdmit = passes.admitRig("stage/clean", { rig: coupledValid, keep: ["lead"] });
        const faultyAdmit = passes.admitRig("stage/faulty", { rig: coupledInvalid, keep: ["lead"] });
        return {
          surfaces: stage.bodies.map((body) => ({
            gaps: (body as { readonly gaps?: () => unknown }).gaps!(),
            lines: (body as { readonly lines?: () => readonly unknown[] }).lines!(),
          })),
          cleanSuccess: cleanAdmit.success,
          faultySuccess: faultyAdmit.success,
        };
      });
      // Canonical rig admission ran once for `cart` despite two different staging/body units.
      assert.equal(
        executed.filter((name) => name === "stagingCompilation.canonicalRig").length,
        3,
      );
      // Canonical gaps BVH map is shared across both bodies.
      assert.equal(result.surfaces[0]!.gaps, result.surfaces[1]!.gaps);
      // Mended invalid rig must not collide with the clean valid rig's cached keep entry.
      assert.equal(result.cleanSuccess, true);
      assert.equal(result.faultySuccess, false);
    } finally {
      db.close();
    }
  });
});
