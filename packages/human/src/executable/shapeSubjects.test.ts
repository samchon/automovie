import type { IAutoMovieModel } from "@automovie/interface";
import { AutoMovieRenderSemanticMask } from "@automovie/render";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanParameters } from "../generation/anatomy/AutoMovieHumanParameters";
import { HUMAN_MOUTH_CLOSED } from "../internal/head/mouth/HUMAN_MOUTH_CLOSED";
import { F1_PARAMETERS } from "./F1_PARAMETERS";
import { buildExplicitModelScene } from "./buildExplicitModelScene";
import { HUMAN_SHAPE_REGIONS } from "./capture/HUMAN_SHAPE_REGIONS";
import { bareHumanParameters } from "./capture/bareHumanParameters";
import { ownHumanShapeFace } from "./capture/ownHumanShapeFace";
import { HUMAN_CAST } from "./capture/people/HUMAN_CAST";
import { reportHumanInspection } from "./capture/reportHumanInspection";
import { subjects } from "./shapeSubjects";

test("sealed inspection regions keep the lower lip chord below the opposing vertex", (): void => {
  // The lower chord bridges a dip of 0.004 mm at the upper vertex.
  const middle = (side: number): number => 1500 + 10 * side * side;
  const mouth = {
    half: 25, middle,
    contact: (side: number) => [middle(side), 140] as const,
    slit: { cut: 0.9, open: { from: 0.4, to: 0.7 }, front: () => 146, behind: () => 9 },
  };
  for (const region of ["shape", "shape.head", "shape.neck.sealed"]) {
    const wall = Float64Array.of(
      0.14, 1.5009, 0,
      0.14, 1.499104, -0.0005,
      0.14, 1.499104, 0.0005,
    );
    HUMAN_SHAPE_REGIONS[region]!.finish!(mouth, wall);
    const gap: number = 1000 * (wall[1]! - (wall[4]! + wall[7]!) / 2);
    assert.ok(gap > 0 && gap <= 2 * HUMAN_MOUTH_CLOSED, `${region} gap ${gap} mm`);
  }
  assert.equal(HUMAN_SHAPE_REGIONS["shape.head.lined"]!.finish, undefined);
});

test("capture without props offers the same named adult shapes as direct inspection", (): void => {
  const offered = subjects(null);
  assert.deepEqual(Object.keys(offered), Object.keys(subjects()));
  assert.equal(typeof offered["caio.shape.neck.lined"]?.create, "function");
  assert.equal(typeof offered["imani.shape.trunk"]?.create, "function");
  assert.equal(typeof offered["shape"]?.create, "function");
  assert.deepEqual(Object.keys(subjects(F1_PARAMETERS)), Object.keys(HUMAN_SHAPE_REGIONS));
});

test("the capture host accepts a measured adult with the model's accuracy", () => {
  const parameters = bareHumanParameters(HUMAN_CAST.caio!.parameters);
  const offer = (accuracy: number) => subjects({ parameters, construction: { accuracy } });
  assert.deepEqual(Object.keys(offer(0.00023)), Object.keys(subjects(parameters)));
  for (const accuracy of [0, -0.0001, NaN, Infinity])
    assert.throws(() => offer(accuracy), /Invalid construction tolerance/u);
});

function exampleScene() {
  const model: IAutoMovieModel = {
    id: "head",
    name: null,
    origin: "generated",
    asset: null,
    body: null,
    materials: [{
      id: "clay",
      name: null,
      baseColor: { r: 0.62, g: 0.58, b: 0.55, a: 1, hex: null },
      opacity: 1,
      metallic: 0,
      roughness: 0.8,
      emissive: null,
      baseColorTexture: null,
    }],
    parts: [
      {
        id: "head",
        name: null,
        material: "clay",
        attachedBone: null,
        transform: null,
        geometry: {
          type: "mesh",
          mesh: {
            positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
            normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
            uvs: null,
            indices: [0, 1, 2],
            skin: null,
          },
        },
      },
      {
        id: "noseWing.right",
        name: null,
        material: "clay",
        attachedBone: null,
        transform: null,
        geometry: {
          type: "mesh",
          mesh: {
            positions: [0, 0, 1, 1, 0, 1, 0, 1, 1],
            normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
            uvs: null,
            indices: [0, 1, 2],
            skin: null,
          },
        },
      },
    ],
  };
  return buildExplicitModelScene(model);
}

test("capture preserves each construction witness in assembly order across a seal", () => {
  const drawn = exampleScene();
  try {
    const notes = [
      { node: "noseRim.right", contract: "crossing", detail: "Miss on alar.right." },
      { node: "skin", contract: "clearance", detail: "Before sealing on shoulder." },
      { node: "skin", contract: "clearance", detail: "After sealing on indextoe.web." },
    ];
    const inspected = reportHumanInspection(drawn, "shape", [], notes);
    const { scene, camera, width, height } = drawn;
    const { findings } = inspected.inspectPlaced!({ scene, camera, width, height, mode: "capture", time: { filmTime: 0 } });
    assert.deepEqual(findings.map(({ check, key, code, paths, message }) => [check, key, code, paths, message]),
      notes.map(({ node, contract, detail }, i) => ["human.construction", String(i), contract, [node], detail]));
  } finally {
    drawn.dispose?.();
  }
});

test("shape inspection keeps input, construction and settled pose findings on every sample", () => {
  const drawn = exampleScene();
  try {
    const failed = AutoMovieHumanParameters.decode(JSON.stringify({ schema: -1, parameters: F1_PARAMETERS }), "auto");
    assert.ok(!failed.success && failed.value);
    const first = failed.errors[0]!;
    const input = [first, { ...first, severity: "warning" as const, path: "$.body", reason: "Read the fitted measure." }];
    drawn.inspectPlaced = ({ time }) => ({
      time, scope: "face", coverage: [],
      findings: [{
        check: "pose", key: "0", code: "joint", category: "error",
        paths: ["jaw"], confidence: "confirmed", message: "Joint limit.", witness: {},
      }],
    });
    const inspected = reportHumanInspection(drawn, "shape", input, [
      { node: "head", contract: "outline order", detail: "Rebuilt the outline." },
    ]);
    for (const filmTime of [0, 1, 0]) {
      const { scene, camera, width, height } = drawn;
      const report = inspected.inspectPlaced!({ scene, camera, width, height, mode: "capture", time: { filmTime } });
      assert.deepEqual(report.time, { filmTime });
      assert.equal(report.scope, "face");
      assert.deepEqual(report.findings.map(({ category, paths, message }) => [category, ...paths, message]), [
        ["error", "$.schema", first.reason],
        ["warning", "$.body", "Read the fitted measure."],
        ["error", "head", "Rebuilt the outline."],
        ["error", "jaw", "Joint limit."],
      ]);
      assert.deepEqual(report.coverage.map(({ key, check }) => [key, check]), [
        ["0", "human.parameters"], ["1", "human.parameters"], ["0", "human.construction"],
      ]);
    }
  } finally {
    drawn.dispose?.();
  }
});

test("explicit shape scenes bind every part to a distinct semantic mask colour", (): void => {
  const drawn = exampleScene();
  try {
    const binding = AutoMovieRenderSemanticMask.of(drawn.scene);
    assert.ok(binding);
    assert.deepEqual(
      binding.mask.entries.map(({ id, label }) => [id, label]),
      [["part:head", "head"], ["part:noseWing.right", "noseWing.right"]],
    );
    const colors = binding.mask.entries.map(({ color }) => color);
    assert.equal(new Set(colors).size, 2);
    assert.ok(colors.every((color) => color !== binding.mask.background));
    const coverage = AutoMovieRenderSemanticMask.auditScene({
      scene: drawn.scene,
      design: binding.design,
      mask: binding.mask,
    });
    assert.deepEqual(coverage.unresolved, []);
    assert.equal(coverage.unaddressed, 0);
    const applied = AutoMovieRenderSemanticMask.apply({
      scene: drawn.scene,
      design: binding.design,
      mask: binding.mask,
    });
    try {
      assert.equal(applied.painted, 2);
      assert.equal(applied.unaddressed, 0);
      assert.deepEqual(applied.unresolved, []);
    } finally {
      applied.restore();
    }
  } finally {
    drawn.dispose?.();
  }
});

test("seam triangle ownership stays symmetric when mirroring reverses corner winding", (): void => {
  const parts: readonly string[] = ["trunk", "leg", "leg.right", "arm", "arm.right"];
  // Left seam face: (trunk, leg, leg) -> leg. Mirrored right face reverses winding to (trunk, leg.right, leg.right) or (leg.right, leg.right, trunk).
  const owners: readonly number[] = [0, 1, 1, 0, 2, 2, 0, 1, 3, 4, 2, 0];
  const left = ownHumanShapeFace(owners, [0, 1, 2], parts, 0);
  const rightReversed = ownHumanShapeFace(owners, [3, 5, 4], parts, 0);
  const rightRotated = ownHumanShapeFace(owners, [4, 5, 3], parts, 0);
  assert.equal(parts[left], "leg");
  assert.equal(parts[rightReversed], "leg.right");
  assert.equal(parts[rightRotated], "leg.right");
  // Positive control: first-corner selection breaks symmetry when winding puts trunk first.
  assert.notEqual(parts[owners[0]!], "leg");
  // Triple junction (trunk, leg, arm) vs mirrored reversed (arm.right, leg.right, trunk) picks the corresponding arm on both sides.
  assert.equal(parts[ownHumanShapeFace(owners, [6, 7, 8], parts, 0)], "arm");
  assert.equal(parts[ownHumanShapeFace(owners, [9, 10, 11], parts, 0)], "arm.right");
});
