import assert from "node:assert/strict";
import { test } from "vitest";

import { registerHumanEditSurface } from "./registerHumanEditSurface";

test("registration preserves asymmetric positions and checks every triangle and vertex", (): void => {
  const mesh = {
    unit: "editor_centimetres",
    pose: "native_neutral_edit_render_mesh_not_retargeted",
    vertices: [[0, 0, 0], [1, 0, 0], [0, 2, 0], [0, 0, 3]],
    triangles: [[0, 1, 2], [0, 2, 3]],
  };
  const registration = {
    units: "mm",
    frame: "reference-neutral-forward-X-up-Y-lateral-Z",
    sourceToRegistered: [0, 0, -10, 0, 10, 0, 0, 0, 0, 10, 0, 0, 1, 2, 3, 1],
  };
  const reference = {
    positions: [0.001, 0.002, 0.003, 0.001, 0.002, -0.007, 0.021, 0.002, 0.003, 0.001, 0.032, 0.003],
    indices: [0, 2, 1, 3, 2, 0],
  };
  const surface = registerHumanEditSurface(mesh, registration, reference, 0);
  assert.equal(surface.reversed, true);
  assert.equal(surface.maximumMm, 0);
  assert.deepEqual(surface.indices, reference.indices);
  assert.throws(() => registerHumanEditSurface(
    { ...mesh, pose: "bind" }, registration, reference, 0,
  ), /neutral editor/);
  assert.throws(() => registerHumanEditSurface(
    mesh, registration, { ...reference, indices: [0, 2, 1, 0, 2, 3] }, 0,
  ), /face 1/);
  reference.positions[11] = 0.004;
  assert.throws(() => registerHumanEditSurface(mesh, registration, reference, 0), /Vertex 3/);
  assert.equal(surface.positions[11], 0.003);
});
