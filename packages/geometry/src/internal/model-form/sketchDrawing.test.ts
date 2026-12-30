import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { assembleModel } from "../model-runtime/assembleModel";
import { bindModel } from "../model-runtime/bindModel";
import { modelForms } from "./modelForms";
import { modelDrawingMesh } from "./modelDrawingMesh";

const padded: IAutoMovieModelDrawing.IPadded = {
  type: "padded", width: 0.8, height: 0.4, depth: 0.6, round: 0.05,
};
const x = { x: 1, y: 0, z: 0 };
const y = { x: 0, y: 1, z: 0 };
const tube: IAutoMovieModelDrawing.ITube = {
  type: "tube", start: { x: 0, y: 0, z: 0 }, radius: 0.02, setback: 0.125,
  runs: [{ toward: x, length: 1 }, { toward: y, length: 0.5 }],
};

function vertices(form: IAutoMovieModelDrawing.IForm): number[][] {
  const mesh = modelDrawingMesh(form);
  const { watertight, volume, degenerate, nonManifoldEdges } = inspectMeshTopology(mesh);
  assert.ok(watertight && volume > 0);
  assert.deepEqual([degenerate, nonManifoldEdges], [0, 0]);
  const p = mesh.positions;
  return Array.from({ length: p.length / 3 }, (_, i) => [p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!]);
}

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} vs ${expected}`);
}

test("sketch drawing offsets every padded rim through a zero corner without a radius floor", () => {
  const halves = [0.4, 0.2, 0.3];
  for (const [axis, along] of (["x", "y", "z"] as const).entries()) {
    const a = (axis + 1) % 3;
    const b = (axis + 2) % 3;
    for (const corner of [0, 0.025, 0.05, 0.09]) {
      const points = vertices({ ...padded, along, corner });
      for (const [i, size] of halves.entries()) {
        close(Math.min(...points.map((p) => p[i]!)), -size);
        close(Math.max(...points.map((p) => p[i]!)), size);
      }
      const end = points.filter((p) => p[axis] === halves[axis]);
      assert.ok(end.length >= 4);
      const r = Math.max(0, corner - padded.round);
      for (const p of end) {
        const u = Math.abs(p[a]!) - (halves[a]! - padded.round - r);
        const v = Math.abs(p[b]!) - (halves[b]! - padded.round - r);
        close(Math.hypot(u, v), r);
      }
    }
  }
  assert.deepEqual(vertices(padded), vertices({ ...padded, along: "y", crown: 0, corner: padded.round }));
  assert.equal(inspectMeshTopology(modelDrawingMesh({ ...padded, round: 0 })).triangles, 12);
});

test("sketch drawing ends the parabolic crown at a single pole inside the stated height", () => {
  const crown = 0.08;
  const points = vertices({ ...padded, crown });
  let top = 0;
  for (const p of points) {
    if (p[1]! < 0.2 - crown) continue;
    const scale = Math.max(Math.abs(p[0]!) / 0.35, Math.abs(p[2]!) / 0.25);
    close(p[1]!, 0.2 - crown * scale * scale);
    if (p[1] === 0.2) {
      ++top;
      close(scale, 0);
    }
  }
  assert.ok(top > 0);
});

test("sketch drawing carries a circular section through tangent and sharp bends without internal caps", () => {
  const points = vertices(tube);
  for (const p of points) {
    const [a, b, c] = p as [number, number, number];
    const d = a <= 0.875 ? b : b >= 0.125 ? a - 1 : Math.hypot(a - 0.875, b - 0.125) - 0.125;
    close(Math.hypot(d, c), tube.radius);
  }
  for (const [a, b] of [[0.875, 0.02], [0.875, -0.02], [0.98, 0.125], [1.02, 0.125]] as const)
    assert.ok(points.some((p) => Math.abs(p[0]! - a) < 1e-12 && Math.abs(p[1]! - b) < 1e-12));
  for (const p of vertices({ ...tube, setback: 0 })) {
    const [a, b, c] = p as [number, number, number];
    close(Math.hypot(a + b <= 1 ? b : a - 1, c), tube.radius);
  }
  const straight = { ...tube, runs: [{ toward: x, length: 1.5 }] };
  assert.deepEqual(vertices({ ...tube, runs: [{ toward: x, length: 1 }, { toward: x, length: 0.5 }] }),
    vertices(straight));
  // No straight span remains where two successive bends meet.
  vertices({ ...tube, runs: [tube.runs[0]!, { toward: y, length: 0.25 },
    { toward: { x: 0, y: 0, z: 1 }, length: 0.125 }] });
});

test("sketch drawing rejects impossible rims, directions, runs and bend radii", () => {
  for (const form of [
    { ...padded, round: -0.01 }, { ...padded, round: 0.2 }, { ...padded, corner: -0.02 },
    { ...padded, corner: 0.3 }, { ...padded, crown: -0.1 }, { ...padded, crown: 0.31 },
    { ...tube, radius: 0 }, { ...tube, runs: [] }, { ...tube, setback: -1 },
    { ...tube, radius: 0.125 }, { ...tube, setback: 0.6 },
    { ...tube, runs: [{ toward: x, length: 0 }] },
    { ...tube, runs: [{ toward: { ...x, x: 2 }, length: 1 }] },
    { ...tube, runs: [tube.runs[0]!, { toward: { ...x, x: -1 }, length: 1 }] },
    { ...tube, runs: [tube.runs[0]!, { toward: y, length: 0.24 }, tube.runs[0]!] },
  ]) assert.throws(() => modelDrawingMesh(form), RangeError);
});

test("sketch drawing binds nested metric expressions and retains findings at the source drawing", () => {
  const size = { dimension: "size" };
  const mass = { dimension: "mass" };
  const fields: Record<string, unknown> = {
    name: "section", draw: { family: "section" }, physics: { mass: 1, material: "wood" },
    parts: [{ id: "panel", shape: { type: "box", width: 1, height: 1, depth: 1 } }],
    drawings: [
      { part: "panel", form: { ...padded, crown: mass } },
      { part: "panel", form: { ...tube, runs: [{ toward: x, length: mass }] } },
      { part: "panel", form: { ...padded, corner: 1 } },
      { part: "panel", form: { type: "group", bodies: [
        { form: { ...padded, along: "z", width: size, height: size, depth: size } },
        { form: { ...tube, start: { ...tube.start, x: size }, runs: [{ toward: y, length: size }] } },
      ] } },
    ],
  };
  const member = {
    id: "section",
    field: (name: string) => Object.hasOwn(fields, name) ? { value: fields[name] } : undefined,
  } as unknown as IAutoMovieCompilerQueryContext.IMember<IAutoMovieModelDeclaration>;
  for (const value of [0.4, 0.6, 0.4]) {
    const issues = new ModelIssues();
    const input = bindModel({} as IAutoMovieCompilerQueryContext, member, [], {
      dimensions: { size: value, mass: 1 },
      provenance: { models: {}, units: { size: "m", mass: "kg" }, bands: {}, figures: {} },
    }, (): never => assert.fail("local dimensions only"), issues);
    assert.deepEqual(issues.errors.map(({ segments }) => segments), [
      ["drawings", 0, "form", "crown"], ["drawings", 1, "form", "runs", 0, "length"],
    ]);
    assert.deepEqual(input.drawings?.[1]?.form, { type: "group", bodies: [
      { form: { ...padded, along: "z", width: value, height: value, depth: value } },
      { form: { ...tube, start: { ...tube.start, x: value }, runs: [{ toward: y, length: value }] } },
    ] });
    const result = assembleModel(input, (shape, physical) => issues.take(modelForms({ shape, physical })), issues);
    assert.deepEqual(issues.errors.slice(2).map(({ kind, segments }) => [kind, ...segments]),
      [["range", "drawings", 2, "form"]]);
    assert.equal(result.model.parts[0]!.geometry.type, "mesh");
  }
});

test("sketch drawing limits crown rows to the part of a narrow cap that needs them", () => {
  const points = vertices({ ...padded, width: 0.10001, depth: 0.10001, crown: 0.1 });
  // A five-micrometre rim still has a real width. Its small radius affects only the tip.
  assert.ok(points.length < 5000);
  assert.ok(points.some((p) => p[1] === 0.2 && !p[0] && !p[2]));
  assert.ok(points.some((p) => p[1] === 0.1 && Math.abs(p[0]! - 0.000005) < 1e-12));
});

test("sketch drawing measures a sixty-degree fillet from its two tangencies", () => {
  const cosine = 0.5;
  const sine = Math.sqrt(3) / 2;
  const turn = { x: cosine, y: sine, z: 0 };
  const points = vertices({ ...tube, runs: [tube.runs[0]!, { toward: turn, length: 1 }] });
  const bend = 0.125 * Math.sqrt(3);
  for (const [a, b, c] of points as [number, number, number][]) {
    const along = (a - 1) * cosine + b * sine;
    const distance = a <= 0.875 ? b : along >= 0.125 ? b * cosine - (a - 1) * sine
      : Math.hypot(a - 0.875, b - bend) - bend;
    close(Math.hypot(distance, c), tube.radius);
  }
  assert.throws(() => modelDrawingMesh({ ...tube, radius: 1e10 }), /budget/);
});
