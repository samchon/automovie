import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieMaterial,
  IAutoMoviePracticalSurfaceTrack,
  IAutoMovieSurfaceGraphicLayerFootage,
  IAutoMovieSurfaceGraphicLayerShot,
  IAutoMovieSurfaceGraphicTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { practicalMaterials } from "./practicalMaterials";
import { resolveShotScreenLayers } from "./resolveShotScreenLayers";
import { surfaceGraphics } from "./surfaceGraphics";

const draws: IAutoMovieCompilerEnvironment.IDraw[] = [{ placement: "reader", model: {
  id: "display", name: null, origin: "generated", asset: null, body: null,
  parts: [{ id: "screen", name: null, material: "dark", transform: null, attachedBone: null,
    geometry: { type: "primitive", shape: { type: "box", width: 1, height: 0.05, depth: 1 } } }],
  materials: ["dark", "lit"].map((id: string, value: number): IAutoMovieMaterial => ({
    id, name: null, baseColor: { r: value, g: value, b: value, a: 1, hex: null }, metallic: 0, roughness: 1,
    emissive: null, opacity: 1, baseColorTexture: null,
  })),
  affordances: [{ id: "face", width: 1, depth: 1, extent: null, frame: {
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

test("shows another shot at its own second", (): void => {
  // Guard monitor replays corridor shot starting at source second 1.5 at half speed:
  // at screen second 2.0 it MUST show source second 2.5!
  const replayLayer: IAutoMovieSurfaceGraphicLayerShot = {
    kind: "shot",
    x: 0,
    y: 0,
    width: 1,
    height: 1,
    shot: "corridor",
    trimStart: 1.5,
    trimEnd: 4.5,
    rate: 0.5,
    afterEnd: "hold",
    pixels: 128,
  };
  const loopLayer: IAutoMovieSurfaceGraphicLayerShot = {
    ...replayLayer,
    trimStart: 1.0,
    trimEnd: 3.0,
    rate: 1.0,
    afterEnd: "loop",
  };
  const darkLayer: IAutoMovieSurfaceGraphicLayerShot = {
    ...replayLayer,
    trimStart: 0,
    trimEnd: 2.0,
    rate: 1.0,
    afterEnd: "dark",
  };
  const missingFootageLayer: IAutoMovieSurfaceGraphicLayerFootage = {
    kind: "footage",
    x: 0,
    y: 0,
    width: 1,
    height: 1,
    source: { type: "sequence", frames: ["f0", "f1"] },
    fps: 24,
    trimStart: 0,
    trimEnd: 2.0,
    afterEnd: "hold",
  };

  const shots = new Map([
    [
      "guard-room",
      { duration: 10, layers: [replayLayer, loopLayer, darkLayer] },
    ],
    ["corridor", { duration: 10, layers: [] }],
  ]);

  const at2 = resolveShotScreenLayers({
    shots,
    shotId: "guard-room",
    screenSecond: 2.0,
  });
  assert.equal(at2.success, true);
  assert.equal(at2.layers[0]!.sourceSecond, 2.5);
  assert.equal(at2.layers[0]!.dark, false);
  // Loop: 1.0 + 2.0*1.0 = 3.0 wraps to 1.0 in [1.0, 3.0).
  assert.equal(at2.layers[1]!.sourceSecond, 1.0);
  // Dark: 0 + 2.0*1.0 >= 2.0 goes dark!
  assert.equal(at2.layers[2]!.dark, true);
  assert.equal(at2.layers[2]!.sourceSecond, null);

  // Hold past trimEnd (screenSecond = 10 -> raw 6.5 >= 4.5) holds at 4.5!
  const at10 = resolveShotScreenLayers({
    shots,
    shotId: "guard-room",
    screenSecond: 10,
  });
  assert.equal(at10.layers[0]!.sourceSecond, 4.5);

  // Direct self-cycle (A -> A) and indirect cycle (A -> B -> A) are refused with exact chain named!
  const directCycle = resolveShotScreenLayers({
    shots: new Map([
      ["self", { duration: 5, layers: [{ ...replayLayer, shot: "self" }] }],
    ]),
    shotId: "self",
    screenSecond: 0,
  });
  assert.equal(directCycle.success, false);
  assert.ok(directCycle.findings[0]!.reason.includes("self -> self"));

  const indirectCycle = resolveShotScreenLayers({
    shots: new Map([
      ["a", { duration: 5, layers: [{ ...replayLayer, shot: "b" }] }],
      ["b", { duration: 5, layers: [{ ...replayLayer, shot: "a" }] }],
    ]),
    shotId: "a",
    screenSecond: 0,
  });
  assert.equal(indirectCycle.success, false);
  assert.ok(indirectCycle.findings[0]!.reason.includes("a -> b -> a"));

  // Footage without a frame at the asked second (sequence has 2 frames, trimEnd=2s, dark past end)
  // vs out-of-range footage frame reports finding cleanly.
  const footageCheck = resolveShotScreenLayers({
    shots: new Map([
      ["cinema", { duration: 5, layers: [{ ...missingFootageLayer, afterEnd: "loop" }] }],
    ]),
    shotId: "cinema",
    screenSecond: 0.5,
  });
  assert.equal(footageCheck.success, false);
  assert.ok(footageCheck.findings[0]!.reason.includes("no frame"));
});

test("draws a background for a feed inside a shown shot", (): void => {
  const shots = new Map([
    [
      "outer",
      {
        duration: 5,
        layers: [
          {
            kind: "shot" as const,
            x: 0,
            y: 0,
            width: 1,
            height: 1,
            shot: "inner",
            afterEnd: "hold" as const,
            pixels: 64,
          },
        ],
      },
    ],
    [
      "inner",
      {
        duration: 5,
        layers: [
          {
            kind: "feed" as const,
            camera: "hall",
            pixels: 32,
            x: 0,
            y: 0,
            width: 1,
            height: 1,
          },
        ],
      },
    ],
  ]);

  // At depth 0, outer renders inner's shot normally; at depth 1 (inside shown shot "inner"),
  // inner's own feed screen draws its graphic background only (no second-depth render).
  const outer = resolveShotScreenLayers({ shots, shotId: "outer", screenSecond: 1, depth: 0 });
  assert.equal(outer.layers[0]!.renderBackgroundOnly, false);
  const innerNested = resolveShotScreenLayers({ shots, shotId: "inner", screenSecond: 1, depth: 1 });
  assert.equal(innerNested.layers[0]!.renderBackgroundOnly, true);
  assert.equal(innerNested.layers[0]!.sourceSecond, null);
});
