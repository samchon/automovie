import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";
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

test("an isolated pair distinguishes unproved faces from proved gaps in the drawing frame", () => {
  // Two overlapping balls of radius 10 mm. The centroids are 12 mm
  // apart, and translation along the upright axis supplies no length.
  const ball: IHumanSkinSketch = {
    start: [6, 290, 0], end: [6, 310, 0], detail: 1.5,
    rows: Array.from({ length: 11 }, (_, i) => {
      const angle = (i + 1) * Math.PI / 12;
      const radius = 10 * Math.sin(angle);
      return Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => [
        6 + radius * Math.cos(j * Math.PI / 8), 300 - 10 * Math.cos(angle), radius * Math.sin(j * Math.PI / 8),
      ]);
    }),
  };
  const mouth = {
    half: 25, middle: () => 0, contact: () => [0, 140] as const,
    slit: { cut: 0.9, open: { from: 0.4, to: 0.7 }, front: () => 146, behind: () => 9 },
  };
  const surface = meshHumanShape({ type: "pair", child: "ball", radius: 0 }, { ball }, mouth, undefined, 0.0000125);
  const { within, open, farthest, missed } = surface.loftFaces!;
  assert.equal(within, 0.0125);
  assert.ok(open.count > 0 && open.count <= surface.indices.length / 3);
  assert.ok(open.at && farthest.at);
  // A reported corner must be in the actual returned mesh. The skin
  // axes are forward, up, right and the drawing axes left, up, forward.
  const [left, up, front] = open.at;
  const p = surface.positions;
  assert.ok(surface.indices.some((v) => p[3 * v] === front * 0.001 &&
    p[3 * v + 1] === up * 0.001 && p[3 * v + 2] === -left * 0.001));
  const issues = surface.notes.filter(({ contract }) => contract.includes("loft face"));
  assert.equal(issues.length, 1);
  assert.equal(issues[0]!.node, "skin");
  const detail = issues[0]!.detail;
  assert.ok(detail.includes(`0.0125 mm bound was unproved for ${open.count} faces`));
  assert.ok(detail.includes("Reference extent 20 mm on ball"));
  assert.ok(detail.includes(`sampled absolute field reading ${farthest.distance} mm`));

  // Check the opposite direction by an exhaustive scan of the returned
  // triangles in metres, independent of the loft's bounded spatial query.
  assert.ok(missed.count > 0 && missed.at);
  const [x, y, z] = missed.at;
  const weights = new Float64Array(3);
  const { indices } = surface;
  for (let i = 0; i < indices.length; i += 3) {
    const a = 3 * indices[i]!, b = 3 * indices[i + 1]!, c = 3 * indices[i + 2]!;
    const squared = AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
      z / 1000, y / 1000, -x / 1000,
      p[a]!, p[a + 1]!, p[a + 2]!,
      p[b]!, p[b + 1]!, p[b + 2]!,
      p[c]!, p[c + 1]!, p[c + 2]!, weights,
    );
    assert.ok(squared > (within / 1000) ** 2, `triangle ${i / 3}`);
  }
  const gaps = surface.notes.filter(({ contract }) => contract.includes("sampled place"));
  assert.equal(gaps.length, 1);
  assert.equal(gaps[0]!.node, "skin");
  assert.ok(gaps[0]!.detail.includes(`${missed.count} sampled places`));
  assert.ok(gaps[0]!.detail.includes("proved farther than 0.0125 mm from every triangle"));
  assert.ok(gaps[0]!.detail.includes(`${x}, ${y}, ${z} mm left, up and forward`));
  assert.match(gaps[0]!.detail, /one side was sampled.*Coverage between samples is unknown/u);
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
  // The first drawing is 16 mm long. On the 32 mm drawing the
  // default physical limit of a tenth of a millimetre is tighter.
  assert.equal(raw.surface.loftFaces!.within, count === 16 ? 0.08 : 0.1);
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
