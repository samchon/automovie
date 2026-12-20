import type {
  IAutoMovieCompilerEnvironment, IAutoMovieEnvironmentLightSet, IAutoMovieFlameCue, IAutoMovieMaterial,
  IAutoMoviePracticalSurfaceTrack, IAutoMovieSurfaceGraphicTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { flameFindings } from "../lighting/flameFindings";
import { practicalMaterials } from "./practicalMaterials";
import { surfaceGraphics } from "./surfaceGraphics";

const draws: IAutoMovieCompilerEnvironment.IDraw[] = [{ placement: "reader", model: {
  id: "display", name: null, origin: "generated", asset: null, body: null, skeleton: null,
  parts: [{ id: "screen", name: null, material: "dark", transform: null, attachedBone: null,
    geometry: { type: "primitive", shape: { type: "box", width: 1, height: 0.05, depth: 1 } } }],
  materials: ["dark", "lit"].map((id: string, value: number): IAutoMovieMaterial => ({
    id, name: null, baseColor: { r: value, g: value, b: value, a: 1, hex: null }, metallic: 0, roughness: 1,
    emissive: null, opacity: 1, baseColorTexture: null,
  })),
  affordances: [{ kind: "surface", id: "face", width: 1, depth: 1, extent: null, frame: {
    translation: { x: 0, y: 0.025, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
  } }],
} }];
const material: IAutoMoviePracticalSurfaceTrack = { node: "reader", part: "screen",
  keys: [{ time: 0, material: "dark" }, { time: 0.5, material: "lit" }] };
const graphic: IAutoMovieSurfaceGraphicTrack = { node: "reader", surface: "face", keys: [
  { time: 0, graphic: { emission: { kind: "printed" }, background: null, layers: [] } },
  { time: 0.5, graphic: { emission: { kind: "emissive", luminance: 100 }, background: null, layers: [] } },
] };

test("material and graphic keys share shot-local limits in arbitrary read order", (): void => {
  const materials: ReturnType<typeof practicalMaterials> = practicalMaterials({ practicalSurfaces: [material] }, draws, 1);
  const pictures: ReturnType<typeof surfaceGraphics> = surfaceGraphics({ surfaceGraphics: [graphic] }, draws, 1);
  assert.ok(materials.success && pictures.success);
  for (const [t, side, key] of [[1, "left", 1], [0.5, undefined, 1], [0, undefined, 0],
    [0.5, "left", 0], [0.5, "right", 1]] as const) {
    assert.equal(materials.value(t, side)[0]?.material, material.keys[key]!.material);
    assert.deepEqual(pictures.value(t, side), [{ node: "reader", surface: "face", key, graphic: graphic.keys[key]!.graphic }]);
  }
});

test("rejects missing and ambiguous bindings and out-of-range keys", (): void => {
  assert.equal(practicalMaterials({ practicalSurfaces: [material] }, [], 1).success, false);
  assert.equal(practicalMaterials({ practicalSurfaces: [material, material] }, draws, 1).success, false);
  assert.equal(practicalMaterials({ practicalSurfaces: [material] }, draws, 0.5).success, false);
  assert.equal(surfaceGraphics({ surfaceGraphics: [graphic] }, [], 1).success, false);
  assert.equal(surfaceGraphics({ surfaceGraphics: [graphic, graphic] }, draws, 1).success, false);
  assert.equal(surfaceGraphics({ surfaceGraphics: [graphic] }, draws, 0.5).success, false);
});

const cue: IAutoMovieFlameCue = {
  id: "cue", node: "reader", emitter: "face", seed: 1, size: { kind: "ember", radius: 0.01 },
};
const emission: IAutoMovieFlameCue.IEmission = {
  luminance: 100, color: { r: 1, g: 0, b: 0, a: null, hex: "#ff0000" },
};

test("refuses each unsupported flame law even when the emitter and emission resolve", (): void => {
  const findings: ReturnType<typeof flameFindings> = flameFindings([
    { ...cue, emission }, { ...cue, id: "wick", emission, size: { kind: "small", height: 0.03, radius: 0.005 } },
    { ...cue, id: "fire", emission, size: { kind: "open", heatRelease: 32, diameter: 0.5 } },
  ], draws, null, 1);
  assert.deepEqual(findings.map((error) => [error.producer, error.kind, error.segments]), [
    ["film.flame", "service", ["flames", 0]], ["film.flame", "service", ["flames", 1]],
    ["film.flame", "service", ["flames", 2]],
  ]);
});

test("locates independent cue faults before requesting a flame law", (): void => {
  const findings: ReturnType<typeof flameFindings> = flameFindings([
    { ...cue, emitter: "fire" },
    { ...cue, node: "absent", seed: -1, emission, size: { kind: "small", height: 0, radius: -1 },
      on: { start: 0.5, end: 1.5 } },
  ], draws, null, 1);
  assert.deepEqual(findings.map((error) => error.segments), [
    ["flames", 0, "emitter"], ["flames", 0, "emission"],
    ["flames", 1, "id"], ["flames", 1, "node"], ["flames", 1, "seed"],
    ["flames", 1, "size", "height"], ["flames", 1, "size", "radius"], ["flames", 1, "on"],
  ]);
});

test("a selected practical must match the emitter and cannot supply flicker from its rest value", (): void => {
  const frame = draws[0]!.model.affordances![0]!.frame;
  const lamp: IAutoMovieEnvironmentLightSet.IEmitter = {
    light: { type: "point", id: "lamp", intensity: 2, range: 3, color: emission.color, transform: frame },
    practical: {
      entryId: cue.node, partId: "screen", materialId: "dark", affordanceId: cue.emitter,
      frame: { position: frame.translation, rotation: frame.rotation },
    },
    channels: [],
  };
  const findings: ReturnType<typeof flameFindings> = flameFindings([
    { ...cue, light: "lamp" }, { ...cue, id: "duplicate", light: "lamp", emission },
    { ...cue, id: "missing", light: "other" },
  ], draws, { lights: [lamp], image: null }, 1);
  assert.deepEqual(findings.map((error) => [error.kind, error.segments]), [
    ["service", ["flames", 0]], ["presentation", ["flames", 1, "light"]],
    ["presentation", ["flames", 1, "emission"]], ["presentation", ["flames", 2, "light"]],
  ]);
});
