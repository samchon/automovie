import type { IAutoMovieModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareClothExchange } from "./prepareClothExchange";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const one = { x: 1, y: 1, z: 1 };
const zero = { x: 0, y: 0, z: 0 };

function towelModel(): IAutoMovieModel {
  return {
    id: "towel",
    name: "towel",
    origin: "generated",
    asset: null,
    skeleton: null,
    body: { mass: 0.12, centerOfMass: null },
    materials: [{
      id: "cotton",
      name: "cotton",
      baseColor: { r: 0.9, g: 0.9, b: 0.9, a: 1, hex: "#e5e5e5" },
      metallic: 0,
      roughness: 0.9,
      emissive: null,
      opacity: 1,
      baseColorTexture: null,
    }],
    parts: [{
      id: "panel",
      name: "panel",
      material: "cotton",
      attachedBone: null,
      transform: { translation: zero, rotation: identity, scale: one },
      geometry: { type: "primitive", shape: { type: "box", width: 0.6, height: 0.004, depth: 0.8 } },
    }],
    affordances: [],
  };
}

function capsuleModel(): IAutoMovieModel {
  return {
    id: "baton",
    name: "baton",
    origin: "generated",
    asset: null,
    skeleton: null,
    body: { mass: 0.4, centerOfMass: null },
    materials: [{
      id: "wood",
      name: "wood",
      baseColor: { r: 0.6, g: 0.4, b: 0.2, a: 1, hex: "#996633" },
      metallic: 0,
      roughness: 0.7,
      emissive: null,
      opacity: 1,
      baseColorTexture: null,
    }],
    parts: [{
      id: "ornament",
      name: "ornament",
      material: "wood",
      attachedBone: null,
      transform: { translation: zero, rotation: identity, scale: one },
      geometry: { type: "primitive", shape: { type: "capsule", radius: 0.03, height: 0.18 } },
    }],
    affordances: [],
  };
}

test("prepareClothExchange solves cloth and rigid capsule once and serves arbitrary seeks", () => {
  const prepared = prepareClothExchange({
    textile: {
      model: towelModel(),
      dimensions: { width: 0.6, length: 0.8, arealMass: 0.25 },
      placement: { position: { x: 0, y: 1.0, z: 0 }, rotation: identity },
      grid: { columns: 5, rows: 5 },
      pins: "corners",
    },
    prop: {
      model: capsuleModel(),
      placement: { position: { x: 0, y: 1.35, z: 0 }, rotation: identity },
      velocity: { x: 0, y: -1.5, z: 0 },
    },
    end: 0.25,
  });
  assert.ok(prepared.success, prepared.success ? "" : JSON.stringify(prepared.errors));
  const { interval, prop, readCloth } = prepared.value;
  assert.deepEqual(interval, { start: 0, end: 0.25 });

  // Arbitrary out-of-order reads return deterministic solved cloth & rigid prop frames.
  const late = readCloth(0.2);
  const early = readCloth(0);
  const lateAgain = readCloth(0.2);
  assert.ok(late.success && early.success && lateAgain.success);
  assert.equal(late.value.status, "solved");
  assert.deepEqual(late.value.surface.mesh.positions, lateAgain.value.surface.mesh.positions);
  assert.ok(prop.read(0.2).success);

  // Out-of-interval read refuses cleanly.
  assert.equal(readCloth(0.5).success, false);
});

test("prepareClothExchange refuses non-positive duration before simulation", () => {
  const bad = prepareClothExchange({
    textile: {
      model: towelModel(),
      dimensions: { width: 0.6, length: 0.8, arealMass: 0.25 },
      placement: { position: zero, rotation: identity },
    },
    prop: {
      model: capsuleModel(),
      placement: { position: { x: 0, y: 1, z: 0 }, rotation: identity },
      velocity: zero,
    },
    end: 0,
  });
  assert.equal(bad.success, false);
  assert.equal(bad.errors[0]?.kind, "timing");
});
