import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinSketch } from "../../internal/profile-loft/IHumanSkinSketch";
import { sealHumanMeshLips } from "../../internal/profile-loft/face/sealHumanMeshLips";
import { smoothSkinNormals } from "../../internal/skin-rig/smoothSkinNormals";
import { HUMAN_SHAPE_REGIONS } from "./HUMAN_SHAPE_REGIONS";
import { meshHumanShape } from "./meshHumanShape";

test("a paired seal needs two coincident lips and a distinct lining", () => {
  const mouth = {
    half: 25, middle: () => 0, contact: () => [0, 140] as const,
    slit: { cut: 0.9, open: { from: 0.4, to: 0.7 }, front: () => 146, behind: () => 9 },
  };
  const position = Float64Array.of(0.14, 0, -0.02, 0.14, 0, 0, 0.14, 0, 0.02, 0.14, 0, 0, 0.14, 0.0009, 0);
  const source = {
    parts: ["lips", "lipSlit"],
    owners: Int32Array.of(0, 0, 0, 0, 1),
    boundaries: { "lip.upper": Int32Array.of(0, 1, 2), "lip.lower": Int32Array.of(0, 3, 2) },
  };
  const sealed = position.slice();
  sealHumanMeshLips(mouth, sealed, source);
  assert.deepEqual(sealed.slice(0, 12), position.slice(0, 12));
  assert.ok(sealed[13]! < position[13]!);
  const displaced = position.slice();
  displaced[10] = 0.0001;
  assert.throws(() => sealHumanMeshLips(mouth, displaced, source), /Unpaired lip contact/u);
  source.owners[3] = 1;
  assert.throws(() => sealHumanMeshLips(mouth, position, source), /Unpaired lip contact/u);
  source.owners[3] = 0;
  source.boundaries["lip.lower"][1] = 1;
  assert.throws(() => sealHumanMeshLips(mouth, position, source), /Unpaired lip contact/u);
});

// Count actual allocations, including buffers discarded before the caller sees them.
function measure(draw: () => ReturnType<typeof meshHumanShape>) {
  const real = globalThis.Float64Array;
  let bytes = 0;
  globalThis.Float64Array = new Proxy(real, {
    construct(target, args) {
      const array: Float64Array = Reflect.construct(target, args);
      bytes += array.byteLength;
      return array;
    },
  });
  try {
    const surface = draw();
    return { surface, bytes };
  } finally {
    globalThis.Float64Array = real;
  }
}

test.each([16, 32])("seal a %i-section lip before computing its only display normals", (count) => {
  const half = count / 2;
  const mouth = {
    half, middle: () => 0, contact: () => [0, 140] as const,
    slit: { cut: 0.9, open: { from: 0.4, to: 0.7 }, front: () => 146, behind: () => 9 },
  };
  const ring = [[0, -3], [2, -2], [3, 0], [2, 2], [0, 3], [-2, 2], [-3, 0], [-2, -2]] as const;
  const lips: IHumanSkinSketch = {
    half, detail: 0.5, start: [-half, 0, 140], end: [half, 0, 140],
    rows: Array.from({ length: count }, (_, i) =>
      ring.map(([y, z]): AutoMovieVector3Tuple => [i + 0.5 - half, -y, 140 + z])),
  };
  const read = (region: string) =>
    measure(() => meshHumanShape("lips", { lips }, mouth, HUMAN_SHAPE_REGIONS[region]!.finish));
  const raw = read("shape.head.lined");
  const sealed = read("shape.head");
  const { normals, ...before } = raw.surface;
  const { normals: after, ...actual } = sealed.surface;
  assert.ok(normals.some((x) => x !== 0));
  assert.notDeepEqual(actual.positions, before.positions);
  sealHumanMeshLips(mouth, before.positions);
  assert.deepEqual(actual, before);
  assert.deepEqual(Array.from(after), smoothSkinNormals(before.positions, before.indices));
  // The raw view needs one 3-vector of doubles per vertex in the display frame.
  const saved = raw.bytes - sealed.bytes;
  assert.ok(saved >= before.positions.byteLength, `saved ${saved} of ${before.positions.byteLength} bytes`);
});
