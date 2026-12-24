import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportModel,
  IAutoMovieExportOutcome,
  IAutoMovieExportSource,
  IAutoMovieModel,
  IAutoMovieTransform,
} from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieExport } from "../../../index";
import { createExportModel } from "../../test/export/createExportModel";

function offset(x: number): IAutoMovieTransform {
  return {
    translation: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

async function prepare(
  length: number, scale: number, angle: number, maximum: number,
  mode: "turn" | "stretch" | "constant" = "turn",
): ReturnType<IAutoMovieExportAdmission["prepare"]> {
  const animated: boolean = mode === "stretch";
  const model: IAutoMovieModel = createExportModel();
  model.skeleton = { id: "rig", bones: [
    { bone: "hips", parent: null, rest: offset(50), constraint: null },
    { bone: "leftUpperArm", parent: "hips", rest: offset(length), constraint: null },
    { bone: "leftLowerArm", parent: "leftUpperArm", rest: offset(2 * length), constraint: null },
    { bone: "rightUpperArm", parent: "hips", rest: offset(-length), constraint: null },
  ] };
  model.parts[0]!.attachedBone = "leftLowerArm";
  model.parts[0]!.transform = offset(length);
  const root: string[] = ["model", model.id];
  const clip: IAutoMovieExportSource.IClip = {
    id: "turn", duration: 1,
    channels: [
      { source: [...root, "joint", "hips"], path: "rotation",
        interpolation: mode === "constant" ? "LINEAR" : "sampled", times: [0, 1] },
      { source: root, path: "scale", interpolation: animated ? "sampled" : "LINEAR", times: [0, 1] },
      { source: [...root, "joint", "leftUpperArm"], path: "translation",
        interpolation: "LINEAR", times: [0, 1] },
    ],
    sample(t: number): number[][] {
      const half: number = mode === "constant" ? angle / 2 : 2 * angle * t * (1 - t);
      return [[0, 0, Math.sin(half), Math.cos(half)],
        animated ? [1, 1 + 4 * t * (1 - t), 0.5] : [scale, scale, scale],
        [animated ? length * (1 + t) : length, 0, 0]];
    },
  };
  const request: IAutoMovieExportModel = {
    type: "model", model: model.id, revision: "revision",
    evaluation: { type: "clips", clips: [{ id: clip.id, start: 0, end: 1 }] },
    target: { format: "glb", recipient: "glTF", extensions: [], influences: 4 },
    required: ["animation"],
    budgets: [
      { feature: "animation", metric: "angle-rad", maximum, coverage: "sampled" },
      { feature: "animation", metric: "position-m", maximum: 0, coverage: "sampled" },
      { feature: "animation", metric: "scale", maximum: animated ? 1 : 0, coverage: "sampled" },
    ],
    allow: [
      { feature: "animation", loss: "baked", source: null },
      { feature: "animation", loss: "approximated", source: null },
      { feature: "geometry", loss: "approximated", source: null },
    ],
    limits: { outputBytes: 100000, captureBytes: 1024, samples: 7 },
  };
  const admission: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request, source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
      revision: "revision", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
      models: [model], clips: [clip], production: null, resources: [], outcomes: [], scenes: [],
      release(): void {},
    }) },
  });
  assert.ok(admission.success);
  return admission.value.prepare();
}

test.each([
  [0.03125, 1, 0.01], [8, 1, 0.01], [8, 4, 0.01], [8, 0.5, Math.PI - 1e-6], [8, 4, 0],
])("reports the rotation contribution for length %d, scale %d and angle %d", async (
  length: number, scale: number, angle: number,
): Promise<void> => {
  const plan: Awaited<ReturnType<typeof prepare>> = await prepare(length, scale, angle, Math.PI);
  assert.ok(plan.success, JSON.stringify(plan));
  const outcome: IAutoMovieExportOutcome = plan.value.report.outcomes.find(
    (item: IAutoMovieExportOutcome): boolean => item.source.at(-1) === "rotation" && item.feature === "animation")!;
  plan.value.dispose();
  assert.equal(outcome.evidence.length, 1);
  const evidence: IAutoMovieExportOutcome["evidence"][number] = outcome.evidence[0]!;
  assert.ok(evidence.type === "measured" && evidence.metric === "angle-rad" && evidence.bound === null);
  assert.ok(nclose(evidence.maximum, angle, 1e-12));
  // Both packed keys are identity. Evaluate the attached part origin at
  // the source midpoint, excluding the common translation of the pivot.
  const x: number = length + (2 * length + length);
  const dx: number = scale * (Math.cos(angle) * x - x);
  const dy: number = scale * Math.sin(angle) * x;
  const observed: number = Math.hypot(dx, dy);
  const index: number = evidence.witness.indexOf("sampled-node-origin-rotation-displacement-limit-m");
  assert.ok(index >= 0);
  const displacement: number = Number(evidence.witness[index + 1]);
  // Collinear offsets perpendicular to the axis attain the envelope.
  assert.ok(nclose(displacement, observed, 1e-12));
});

test("includes an off-key nonuniform scale and a moving child without extra reads", async (): Promise<void> => {
  const plan: Awaited<ReturnType<typeof prepare>> = await prepare(1, 1, 0.1, Math.PI, "stretch");
  assert.ok(plan.success, JSON.stringify(plan));
  const outcome: IAutoMovieExportOutcome = plan.value.report.outcomes.find(
    (item: IAutoMovieExportOutcome): boolean => item.source.at(-1) === "rotation" && item.feature === "animation")!;
  plan.value.dispose();
  const evidence: IAutoMovieExportOutcome["evidence"][number] = outcome.evidence[0]!;
  assert.ok(evidence.type === "measured");
  // The longest local chain is 2 + 2 + 1. Y scale peaks at 2 between keys.
  assert.deepEqual(evidence.witness.slice(-4, -2), ["sampled-node-origin-reach-m", "10"]);
  const displacement: number = Number(evidence.witness.at(-1));
  for (const t of [0.25, 0.5, 0.75]) {
    const x: number = 4 + t;
    const angle: number = 0.4 * t * (1 - t);
    const y: number = (1 + 4 * t * (1 - t)) * x * Math.sin(angle);
    assert.ok(Math.hypot(x * Math.cos(angle) - x, y) <= displacement);
  }
});

test("still reports local rotation rounding when the angular budget is zero", async (): Promise<void> => {
  const plan: Awaited<ReturnType<typeof prepare>> = await prepare(8, 4, 0.01, 0, "constant");
  assert.ok(plan.success, JSON.stringify(plan));
  plan.value.dispose();
  assert.equal(plan.warnings?.length, 1);
  assert.equal(plan.warnings![0]!.kind, "loss");
  assert.match(plan.warnings![0]!.expected, /angle-rad/);
});
