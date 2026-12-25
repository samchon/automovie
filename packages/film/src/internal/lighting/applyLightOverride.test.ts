import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieLightBase } from "@automovie/interface";

import { applyLightOverride } from "./applyLightOverride";

const lamp: IAutoMovieLightBase = {
  id: "key",
  intensity: 12,
  color: { r: 1, g: 0.5, b: 0.25, a: null, hex: null },
  transform: {
    translation: { x: -2, y: 3, z: 1 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 2, z: 1 },
  },
};

test("applies explicit zero to a point light and borrows untouched staged data", () => {
  const shadow = { mapSize: 512, bias: -0.001, normalBias: 0.02, near: 0.1, far: 20 };
  const point = { ...lamp, type: "point", range: 8, castShadow: true, shadow } as const;
  const override = applyLightOverride(point, { intensity: 0, range: 0 });

  assert.deepEqual(override, { ...point, intensity: 0, range: 0 });
  assert.notStrictEqual(override, point);
  assert.strictEqual(override.transform, lamp.transform);
  assert.strictEqual(override.color, lamp.color);
  assert.strictEqual(override.shadow, shadow);
});

test("moves a light while preserving the other staged transform records", () => {
  const position = { x: 1, y: -4, z: 2 };
  const moved = applyLightOverride(
    { ...lamp, type: "point", range: 8 },
    { position },
  );

  assert.deepEqual(moved.transform.translation, position);
  assert.notStrictEqual(moved.transform, lamp.transform);
  assert.strictEqual(moved.transform.rotation, lamp.transform.rotation);
  assert.strictEqual(moved.transform.scale, lamp.transform.scale);
  assert.deepEqual(lamp.transform.translation, { x: -2, y: 3, z: 1 });
});

test("a panel takes the size that a track writes, and no other light does", () => {
  const panel = { ...lamp, type: "area", width: 2, height: 3 } as const;
  assert.deepEqual(applyLightOverride(panel, { width: 0.5 }), { ...panel, width: 0.5 });
  assert.deepEqual(applyLightOverride(panel, { width: 0.5, height: 1 }), { ...panel, width: 0.5, height: 1 });
  const point = { ...lamp, type: "point", range: 8 } as const;
  assert.deepEqual(applyLightOverride(point, { width: 0.5, height: 1 }), point);
});

test("a point and a spot light keep their staged distribution and picture", () => {
  const pattern = {
    distribution: { polar: [0, 90], shares: [[1, 0]] },
    picture: { halfAngle: 20, columns: 1, colors: [{ r: 1, g: 0, b: 0, a: null, hex: null }] },
  };
  const point = { ...lamp, ...pattern, type: "point", range: 8 } as const;
  const spot = { ...lamp, ...pattern, type: "spot", range: 8, coneAngle: 45 } as const;
  assert.deepEqual(applyLightOverride(point, { intensity: 3 }), { ...point, intensity: 3 });
  assert.deepEqual(applyLightOverride(spot, { coneAngle: 30 }), { ...spot, coneAngle: 30 });
});

test("applies only the fields a directional, spot or panel light carries", () => {
  const override = { intensity: 3, range: 14, coneAngle: 30 };
  assert.deepEqual(applyLightOverride({ ...lamp, type: "directional" }, override), {
    ...lamp,
    type: "directional",
    intensity: 3,
  });
  assert.deepEqual(applyLightOverride({ ...lamp, type: "spot", range: 8, coneAngle: 45 }, override), {
    ...lamp,
    type: "spot",
    intensity: 3,
    range: 14,
    coneAngle: 30,
  });
  assert.deepEqual(applyLightOverride({ ...lamp, type: "area", width: 2, height: 3 }, override), {
    ...lamp,
    type: "area",
    intensity: 3,
    width: 2,
    height: 3,
  });
});
