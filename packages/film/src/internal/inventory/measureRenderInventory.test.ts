import type { IAutoMovieMeasureRenderInventory, IAutoMovieSceneNode } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureRenderInventory } from "./measureRenderInventory";

const input: IAutoMovieMeasureRenderInventory.IProps = {
  subject: {
    scene: { id: "set", name: null, nodes: [], lights: [], cameras: [] },
    models: [],
    film: { optics: { ev100: 0, toneMapping: "agx" } },
  },
  mask: {
    version: 2, protocol: "automovie.semantic-mask.v2", background: "#000000",
    entries: [], unaddressed: [], digest: "empty",
  },
  settings: {
    width: 1280, height: 720, pixelRatio: 2, shadowType: "pcf", toneMapping: "none", exposure: 1,
  },
};

test("measures one full-resolution linear film pass and distinguishes an unknown raster", (): void => {
  const sized = measureRenderInventory(input);
  assert.ok(sized.success);
  const { drawCalls, triangles, textures, textureBytes } = sized.value.totals;
  assert.deepEqual([drawCalls, triangles, textures, textureBytes], [1, 2, 2, 44_236_800]);
  const unsized = measureRenderInventory({ subject: input.subject, mask: input.mask });
  assert.ok(unsized.success);
  assert.equal(unsized.value.totals.textureBytes, null);
  assert.equal(unsized.value.totals.textures, null);
  assert.deepEqual(unsized.value.gaps.map((gap) => gap.metric), ["textures", "textureBytes"]);
});

test("leaves a total open when one drawable does not state its cost", (): void => {
  const cost = { triangles: 900, vertices: 1200, drawCalls: 1, instanceSlots: 300, geometryBytes: 48_000 };
  const totals = (cost_: typeof cost | null) => {
    const measured = measureRenderInventory({ ...input, subject: { ...input.subject, drawables: [
      { id: "hair:mane", kind: "hair", label: null, owner: null, nodes: ["mane"], materials: [], cost: cost_ },
    ] } });
    assert.ok(measured.success);
    const { triangles, vertices, drawCalls, instanceSlots, geometryBytes, nodes } = measured.value.totals;
    return [triangles, vertices, drawCalls, instanceSlots, geometryBytes, nodes];
  };
  // Without a shadow the outline guide draws the 900 triangles once more, and
  // the film pass adds two triangles, each in one draw.
  assert.deepEqual(totals(cost), [1802, 1200, 3, 300, 48_000, 1]);
  assert.deepEqual(totals(null), [null, null, null, null, null, 1]);
});

test("counts the ground that is drawn and names the surface that is not", (): void => {
  const pad = (id: string, depth: number) => ({
    id, kind: "platform" as const, height: { kind: "constant" as const, value: 0 },
    polygon: [[0, 0], [2, 0], [2, depth], [0, depth]].map(([x, z]) => ({ x: x!, y: 0, z: z! })),
  });
  const space = { id: "yard", walkable: [], surfaces: [pad("floor", 1), pad("line", 0)] };
  const measured = measureRenderInventory({ ...input, subject: { ...input.subject, scene: { ...input.subject.scene, space } } });
  assert.ok(!measured.success);
  assert.deepEqual(measured.errors.map(({ path }) => path), ["$input.subject.scene.space.surfaces[1].polygon"]);
  // Two triangles of the floor, once more in the outline guide, beside the film pass.
  assert.equal(measured.value?.totals.vertices, 4);
});

test("counts the mesh that a flame draws", (): void => {
  const measured = measureRenderInventory({ ...input, subject: { ...input.subject, flames: [
    { id: "coal", node: "brazier", emitter: "bed", seed: 1, size: { kind: "ember", radius: 0.01 } },
  ] } });
  assert.ok(measured.success);
  const { triangles, vertices, drawCalls } = measured.value.totals;
  // A disc of 32 corners, once more in the outline guide, beside the film pass.
  assert.deepEqual([triangles, vertices, drawCalls], [66, 33, 3]);
});

test("refuses a filter only when the stated backend cannot draw it", (): void => {
  const scene = {
    ...input.subject.scene,
    lights: [{
      id: "lamp", type: "point" as const, color: { r: 1, g: 1, b: 1, a: null, hex: null }, intensity: 1, range: 0, castShadow: true,
      transform: {
        translation: { x: 0, y: 2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
      },
    }],
  };
  const lit = { ...input, settings: { ...input.settings!, shadowType: "vsm" as const }, subject: { ...input.subject, scene } };
  const paths = (point: readonly ("pcf" | "vsm")[]): string[] => {
    const measured = measureRenderInventory({ ...lit, capabilities: { shadowFilters: { point } } });
    return measured.success ? [] : measured.errors.map((error) => error.path);
  };
  assert.ok(measureRenderInventory(lit).success);
  assert.deepEqual(paths(["pcf", "vsm"]), []);
  assert.deepEqual(paths(["pcf"]), ["$input.lights[0].castShadow"]);
});

test("reports all absent model references alongside invalid sizing and keeps the next request independent", (): void => {
  const nodes: IAutoMovieSceneNode[] = ["a", "b"].map((id) => ({
    id, model: "missing", motion: null, pose: null,
    transform: {
      translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
    },
  }));
  const result = measureRenderInventory({
    ...input, settings: { ...input.settings!, width: 0 },
    subject: { ...input.subject, scene: { ...input.subject.scene, nodes } },
  });
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.deepEqual(result.errors.map((error) => error.path), [
    "$input.settings.width", "$input.subject.scene.nodes[0].model", "$input.subject.scene.nodes[1].model",
  ]);
  assert.ok(measureRenderInventory(input).success);
});
