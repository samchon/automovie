import type {
  IAutoMovieCompilerEnvironment, IAutoMovieMaterial, IAutoMoviePracticalSurfaceTrack, IAutoMovieSurfaceGraphicTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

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

test("tracks on different slots of one part run side by side", (): void => {
  const both: ReturnType<typeof practicalMaterials> = practicalMaterials(
    { practicalSurfaces: [{ ...material, slot: 0 }, { ...material, slot: 2 }] }, draws, 1);
  assert.ok(both.success);
  assert.deepEqual(both.value(0).map(({ slot }): unknown => slot), [0, 2]);
  for (const slot of [undefined, 2]) {
    const taken: ReturnType<typeof practicalMaterials> = practicalMaterials(
      { practicalSurfaces: [{ ...material, slot: 2 }, { ...material, ...(slot === undefined ? {} : { slot }) }] }, draws, 1);
    assert.ok(!taken.success);
    assert.deepEqual(taken.errors.map(({ segments }) => segments), [["practicalSurfaces", 1]]);
    assert.deepEqual(taken.value(0).map((surface): unknown => surface.slot), [2]);
  }
});

test("leaves out the track without a target and the key without a time, and shows the others", (): void => {
  const [dark, lit] = material.keys;
  const [printed, bright] = graphic.keys;
  // The tracks, the drawn models, the seconds, where each fault is, and what is seen at 0.75 s.
  for (const [keys, shown, seconds, segments, seen] of [
    [[material.keys], [], 1, [["practicalSurfaces", 0]], []],
    [[material.keys, material.keys], draws, 1, [["practicalSurfaces", 1]], ["lit"]],
    [[material.keys], draws, 0.5, [["practicalSurfaces", 0, "keys", 1]], ["dark"]],
    [[[lit!]], draws, 1, [["practicalSurfaces", 0, "keys"]], ["lit"]],
    [[[dark!, { time: 0.5, material: "red" }]], draws, 1, [["practicalSurfaces", 0, "keys", 1]], ["dark"]],
  ] as const) {
    const read: ReturnType<typeof practicalMaterials> = practicalMaterials(
      { practicalSurfaces: keys.map((track) => ({ ...material, keys: [...track] })) }, shown, seconds);
    assert.ok(!read.success);
    assert.deepEqual(read.errors.map((error) => error.segments), segments);
    assert.deepEqual(read.value(0.75).map((surface): string => surface.material), seen);
  }
  for (const [keys, shown, seconds, segments, seen] of [
    [[graphic.keys], [], 1, [["surfaceGraphics", 0]], []],
    [[graphic.keys, graphic.keys], draws, 1, [["surfaceGraphics", 1]], [1]],
    [[graphic.keys], draws, 0.5, [["surfaceGraphics", 0, "keys", 1]], [0]],
    // A key keeps its declared position when one before it cannot be drawn.
    [[[{ ...printed!, time: -1 }, bright!]], draws, 1, [["surfaceGraphics", 0], ["surfaceGraphics", 0, "keys", 0]], [1]],
  ] as const) {
    const read: ReturnType<typeof surfaceGraphics> = surfaceGraphics(
      { surfaceGraphics: keys.map((track) => ({ ...graphic, keys: [...track] })) }, shown, seconds);
    assert.ok(!read.success);
    assert.deepEqual(read.errors.map((error) => error.segments), segments);
    assert.deepEqual(read.value(0.75).map(({ key }): number => key), seen);
  }
});
