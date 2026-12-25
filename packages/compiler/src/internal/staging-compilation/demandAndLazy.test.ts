import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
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
  test("staging.motion and prepareLoads skip reportStaging and share one played motion with lazy staging.report", (): void => {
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

      // Repeated direct loads() timestamps reuse the cached load reader.
      assert.ok(compiler.staging.loads({ staging: "barrier", second: 0.5, side: "right" }).success);
      assert.ok(compiler.staging.loads({ staging: "barrier", second: 1.5, side: "right" }).success);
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

  test("demand.horizon caps compiled motion duration upfront", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.replace([ball, falls("falls", 4)]).success);
      const capped = compiler.staging.motion({
        staging: "falls",
        demand: { horizon: 1.5 },
      });
      assert.ok(capped.success);
      assert.equal(capped.value.interval.start, 0);
      assert.equal(capped.value.interval.end, 1.5);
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

  test("canonical rig admission and surface BVH caches share across bodies and keep masks", (): void => {
    const executed: string[] = [];
    const db = createDatabase({
      observe(event) {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    try {
      const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
      const cart = createCartRig("cart", [{ id: "rear" }, { id: "front" }]);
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
        return stage.bodies.map((body) => ({
          gaps: (body as { readonly gaps?: () => unknown }).gaps!(),
          lines: (body as { readonly lines?: () => readonly unknown[] }).lines!(),
        }));
      });
      // Canonical rig admission ran once despite two different staging/body units.
      assert.equal(
        executed.filter((name) => name === "stagingCompilation.canonicalRig").length,
        1,
      );
      // Canonical gaps BVH map is shared across both bodies.
      assert.equal(result[0]!.gaps, result[1]!.gaps);
    } finally {
      db.close();
    }
  });
});
