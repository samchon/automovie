import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartPerformance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { openPartFixture } from "../archetypes/openPartFixture";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurnstile } from "../../../templates/architecture/AutoMovieArchetypeTurnstile";
import {
  compareFindingStages,
  comparePartFindingStages,
  inspectPlayResult,
  readPartFindings,
  type IFindingStage,
} from "./readPartFindings";

const IDENTITY = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;

function finding(overrides: Record<string, unknown> = {}) {
  return {
    severity: "error" as const,
    domain: "compiler",
    kind: "range",
    path: "$.root",
    value: 1,
    reason: "outside range",
    ...overrides,
  };
}

test("compares independently allocated findings and stages losslessly", () => {
  const left = finding({ value: { x: 1, y: [0, -0] } });
  const right = finding({ value: { x: 1, y: [0, -0] } });
  const stage = (errors: readonly ReturnType<typeof finding>[]): IFindingStage => ({ errors, warnings: [] });
  assert.deepEqual(compareFindingStages(stage([left]), stage([right])), []);
  // Own-key presence matters: an absent producer differs from an explicit undefined one.
  assert.ok(compareFindingStages(stage([finding()]), stage([finding({ producer: undefined })])).length > 0);
  // Signed zero and changed values matter.
  assert.ok(compareFindingStages(stage([finding({ value: 0 })]), stage([finding({ value: -0 })])).length > 0);
  assert.ok(compareFindingStages(stage([finding()]), stage([finding({ reason: "other" })])).length > 0);
  // A changed stage and order/duplication remain distinct.
  assert.ok(compareFindingStages({ errors: [left], warnings: [] }, { errors: [], warnings: [finding({ ...left, severity: "warning" })] }).length >= 2);
  const duplicate = { errors: [left, right], warnings: [] };
  const single = { errors: [left], warnings: [] };
  assert.equal(compareFindingStages(duplicate, single).length, 1);
  assert.ok(compareFindingStages(
    { errors: [finding({ reason: "a" }), finding({ reason: "b" })], warnings: [] },
    { errors: [finding({ reason: "b" }), finding({ reason: "a" })], warnings: [] },
  ).length > 0);
});

test("keeps the dependency forest, explicit names, skipped stages and ordered findings", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const broken = AutoMovieArchetypePart.leaf({
      element: {
        material: "wood",
        shape: { type: "box", width: -0.1, height: 0.1, depth: 0.1 },
        weight: { type: "measured", kg: 1 },
      },
      ports: { base: { frame: IDENTITY, accepts: "both" } },
    });
    const child = AutoMovieArchetypePart.model("child", AutoMovieArchetypePart.use(broken));
    const root = AutoMovieArchetypePart.use({ type: "reference", target: "part-model", id: "child" });
    const stages = readPartFindings(compiler, root, {}, { ports: ["base"], controls: [] }, [child]);
    assert.deepEqual(stages.admission.errors, []);
    assert.ok(stages.compile.errors.length > 0, "the broken dependency reports its finding");
    assert.ok(stages.compile.errors.some(({ path }) => path.length > 0));
    assert.ok(comparePartFindingStages(stages, stages).length === 0);
    // Explicit names are used without retrying after a failure.
    const direct = readPartFindings(compiler, broken, {}, { ports: ["missing"], controls: [] });
    assert.ok(direct.prepare.errors.length > 0);
    assert.equal(direct.pose.ran, false);
  } finally {
    compiler.close();
  }
});

function blockedPerformance(): IAutoMoviePartPerformance {
  return {
    body: "thing",
    bodies: { thing: "thing" },
    seconds: 1,
    tolerance: { distance: 1e-8, angle: 1e-4, time: 0.001 },
    request: { ports: [], controls: ["barrierArm", "release"] },
    statements: [{
      type: "group",
      id: "move",
      statements: [
        { type: "instant", id: "at0", at: { type: "second", second: 0 } },
        { type: "instant", id: "at1", at: { type: "second", second: 1 } },
        {
          type: "keys",
          id: "keys",
          body: "thing",
          pace: { type: "keyed" },
          keys: [
            { at: { type: "instant", id: "at0" }, values: [{ of: "barrierArm", value: 0 }, { of: "release", value: 0 }] },
            { at: { type: "instant", id: "at1" }, values: [{ of: "barrierArm", value: 120 }, { of: "release", value: 0 }] },
          ],
        },
      ],
    }],
  };
}

function blockedScene() {
  return {
    space: { type: "space" as const, id: "room", places: [] },
    body: "thing",
    bodies: [{
      id: "thing",
      rig: { type: "reference" as const, target: "part-model" as const, id: "thing" },
      fixed: true,
      start: {
        in: { type: "world" as const },
        place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    }],
    bindings: [],
    attachments: [],
    seconds: 1,
    tolerance: { distance: 1e-8, angle: 1e-4, time: 0.001 },
    request: { ports: [], controls: ["barrierArm", "release"] },
    statements: blockedPerformance().statements,
  };
}

test("failed stage and scene admissions return null handles and retain motion separately", () => {
  const fixture = openPartFixture({ thing: AutoMovieArchetypeTurnstile.part({ kind: "tripod" }) });
  try {
    const staged = fixture.compiler.parts.stage(blockedPerformance());
    const stage = inspectPlayResult(staged);
    assert.equal(stage.success, false);
    assert.equal(stage.value, null);
    assert.equal(stage.liveHandle, false);
    assert.ok(stage.findings.errors.length > 0);
    assert.equal(stage.motion, staged.success ? undefined : staged.motion);
    assert.ok(stage.motion !== undefined, "a blocked staging keeps its compiled motion for inspection");

    const scene = inspectPlayResult(fixture.compiler.parts.scene(blockedScene()));
    assert.equal(scene.success, false);
    assert.equal(scene.value, null);
    assert.equal(scene.liveHandle, false);
    assert.ok(scene.findings.errors.length > 0);
  } finally {
    fixture.close();
  }
});
