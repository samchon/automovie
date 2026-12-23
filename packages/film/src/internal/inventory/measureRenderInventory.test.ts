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
