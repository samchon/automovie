import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGarmentInspectionTopology } from "./IGarmentInspectionTopology";
import { prepareGarmentInspection } from "./prepareGarmentInspection";

function quadTopology(): IGarmentInspectionTopology {
  // 2x2 vertical panel: width 1 m, height 1 m, top rim "neck", bottom rim "hem".
  return {
    flat: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ],
    panels: ["front", "front", "front", "front"],
    particles: [0, 1, 2, 3],
    indices: [0, 1, 2, 1, 3, 2],
    rims: [
      { particles: [2, 3], names: ["neck", "neck"] },
      { particles: [0, 1], names: ["hem", "hem"] },
    ],
  };
}

test("prepareGarmentInspection measures extension, clearance, drop, rise and fold once prepared", () => {
  const prepared = prepareGarmentInspection(quadTopology());
  assert.ok(prepared.success);
  const reader = prepared.value;

  // Flat undeformed vertical panel in XY plane.
  const rest = [
    0, 0, 0,
    1, 0, 0,
    0, 1, 0,
    1, 1, 0,
  ];
  assert.ok(nclose(reader.extension(rest), 0, 1e-12));
  assert.ok(nclose(reader.drop(rest, "neck", "hem"), 1, 1e-12));
  assert.ok(nclose(reader.rise(rest, "neck"), -1, 1e-12));
  const restFold = reader.fold(rest, { panel: "front", height: 0.5, reach: 0.6 });
  assert.ok(nclose(restFold.span, 1, 1e-12));
  assert.ok(nclose(restFold.area, 1, 1e-12));

  // Stretch vertically by 10%.
  const stretched = [
    0, 0, 0,
    1, 0, 0,
    0, 1.1, 0,
    1, 1.1, 0,
  ];
  assert.ok(nclose(reader.extension(stretched), 0.1, 1e-12));
  assert.ok(nclose(reader.drop(stretched, "neck", "hem"), 1.1, 1e-12));

  // Sphere collider at (-0.08, 0.5, -0.08) with radius 0.1 m overlaps the left-edge AABB
  // and stands Math.hypot(0.08, 0.08) - 0.1 m clear of the thread along x = 0.
  const clearance = reader.clearance(rest, [{
    pose: { position: { x: -0.08, y: 0.5, z: -0.08 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    shapes: [{
      id: "body",
      kind: "sphere",
      material: "skin",
      radius: 0.1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }],
  }]);
  assert.ok(nclose(clearance, Math.hypot(0.08, 0.08) - 0.1, 1e-9));

  // Distant collider outside every thread AABB yields Infinity.
  const distant = reader.clearance(rest, [{
    pose: { position: { x: 0.5, y: 0.5, z: -0.5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    shapes: [{
      id: "body",
      kind: "sphere",
      material: "skin",
      radius: 0.1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }],
  }]);
  assert.equal(distant, Infinity);
});

test("prepareGarmentInspection refuses malformed triangle indices before reading", () => {
  const bad = prepareGarmentInspection({
    ...quadTopology(),
    indices: [0, 1, 99],
  });
  assert.equal(bad.success, false);
  assert.equal(bad.errors[0]?.kind, "range");
});
