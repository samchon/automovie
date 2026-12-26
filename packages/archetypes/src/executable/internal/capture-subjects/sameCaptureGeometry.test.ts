import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../cases/internal/archetypeFamilyCompiler";
import { subjects } from "../../subjects";
import { archetypeCaptureCatalog } from "../archetypeCaptureCatalog";
import { sameCaptureGeometry } from "./sameCaptureGeometry";

test("a posed subject binds its detached rest geometry before moving the parts", async () => {
  const name = "seat-office-swivel";
  const scene = await subjects()[name]!.create();
  try {
    assert.ok(scene.scene.getObjectByName(name));
    assert.ok(scene.inspectPlaced);
  } finally {
    scene.dispose();
  }
});

test("fixed geometry requires the same ordered ids, shapes and vertex values", () => {
  const { members } = archetypeCaptureCatalog()["instrument-upright-piano-open"]!(archetypeFamilyCompiler.model);
  const { scene, pose } = members[0]!;
  const rest = scene.parts;
  const posed = pose!.parts;
  assert.ok(sameCaptureGeometry(rest, posed));
  assert.ok(!sameCaptureGeometry(rest, posed.slice(1)));
  assert.ok(!sameCaptureGeometry(rest, [...posed].reverse()));
  assert.ok(!sameCaptureGeometry(rest, [{ ...posed[0]!, id: "other" }, ...posed.slice(1)]));
  assert.ok(!sameCaptureGeometry(rest, [{ ...posed[0]!, geometry: posed[1]!.geometry }, ...posed.slice(1)]));

  const part = rest.find(({ geometry }) => geometry.type === "mesh")!;
  assert.ok(part.geometry.type === "mesh");
  const mesh = part.geometry.mesh;
  for (const positions of [Array.from(mesh.positions), Float32Array.from(mesh.positions)]) {
    const original = { ...part, geometry: { type: "mesh", mesh: { ...mesh, positions } } } as const;
    const copy = structuredClone(original);
    assert.ok(sameCaptureGeometry([original], [copy]));
    copy.geometry.mesh.positions[0] = copy.geometry.mesh.positions[0]! + 1;
    assert.ok(!sameCaptureGeometry([original], [copy]));
  }
});
