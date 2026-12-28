import type { IAutoMovieMesh, IAutoMovieModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { identity } from "../internal/rigid-transforms/transform/identity";
import { AutoMovieGeometryModelLod } from "./AutoMovieGeometryModelLod";

function sphereMesh(radius: number, rings: number, spokes: number): IAutoMovieMesh {
  const positions: number[] = [0, radius, 0];
  const normals: number[] = [0, 1, 0];
  const uvs: number[] = [0.5, 0];
  for (let i: number = 1; i < rings; ++i) {
    for (let k: number = 0; k < spokes; ++k) {
      const down: number = (i / rings) * Math.PI;
      const round: number = (k / spokes) * 2 * Math.PI;
      const nx: number = Math.sin(down) * Math.cos(round);
      const ny: number = Math.cos(down);
      const nz: number = Math.sin(down) * Math.sin(round);
      positions.push(radius * nx, radius * ny, radius * nz);
      normals.push(nx, ny, nz);
      uvs.push(k / spokes, i / rings);
    }
  }
  positions.push(0, -radius, 0);
  normals.push(0, -1, 0);
  uvs.push(0.5, 1);
  const last: number = positions.length / 3 - 1;
  const at = (ring: number, spoke: number): number => 1 + ring * spokes + (spoke % spokes);
  const indices: number[] = [];
  for (let k: number = 0; k < spokes; ++k) {
    indices.push(0, at(0, k + 1), at(0, k));
    for (let i: number = 0; i < rings - 2; ++i) {
      indices.push(
        at(i, k), at(i, k + 1), at(i + 1, k),
        at(i, k + 1), at(i + 1, k + 1), at(i + 1, k),
      );
    }
    indices.push(last, at(rings - 2, k), at(rings - 2, k + 1));
  }
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    indices: new Uint16Array(indices),
    skin: null,
  };
}

function repeatedModel(count: number, includeSkinned: boolean = false): IAutoMovieModel {
  const base = sphereMesh(1, 12, 24);
  const skinned: IAutoMovieMesh = {
    ...sphereMesh(0.5, 6, 8),
    skin: {
      joints: ["root"],
      boneIndices: new Uint16Array(4 * (2 + 5 * 8)),
      weights: new Float32Array(4 * (2 + 5 * 8)).fill(1),
    },
  };
  return {
    id: `kit_${count}`,
    name: `Kit ${count}`,
    origin: "generated",
    parts: [
      ...Array.from({ length: count }, (_, i) => ({
        id: `orb_${i}`,
        name: `orb_${i}`,
        material: "mat",
        attachedBone: null,
        geometry: { type: "mesh" as const, mesh: base },
        transform: { ...identity(), translation: { x: i * 3, y: 0, z: 0 } },
      })),
      ...(includeSkinned
        ? [
            {
              id: "hero_skin",
              name: "hero_skin",
              material: "mat",
              attachedBone: "root",
              geometry: { type: "mesh" as const, mesh: skinned },
              transform: identity(),
            },
          ]
        : []),
    ],
    materials: [
      {
        id: "mat",
        name: "mat",
        baseColor: { r: 0.5, g: 0.5, b: 0.5, a: 1, hex: "#808080" },
        baseColorTexture: null,
        emissive: null,
        metallic: 0,
        roughness: 0.8,
        opacity: 1,
      },
    ],
    images: [],
    body: null,
    affordances: [],
    asset: null,
  };
}

describe("AutoMovieGeometryModelLod (#8763)", () => {
  test("shares reduction once per unique repeated part across N and 2N, refuses single-use unprofitable models, and preserves skinned parts", () => {
    const singleUse = AutoMovieGeometryModelLod.prepare({
      model: repeatedModel(4),
      errors: [0.02, 0.08],
      expectedUses: 1,
      minUses: 2,
    });
    assert.equal(singleUse.eligible, false);
    assert.equal(singleUse.reason, "unprofitable");
    assert.equal(singleUse.uniquePartsReduced, 0);
    assert.equal(singleUse.tiers.length, 0);
    const singleSel = AutoMovieGeometryModelLod.select(singleUse, {
      projection: "perspective",
      focalLengthX: 1000,
      focalLengthY: 1000,
      minDepth: 500,
      maxExtentX: 15,
      maxExtentY: 2,
      maxPixelError: 0.5,
    });
    assert.equal(singleSel.tierIndex, null);
    assert.equal(singleSel.model, singleUse.original);
    assert.equal(singleSel.reason, "unprofitable");

    // N=4 and 2N=8 repeated spheres reduce only 1 unique prototype per error tier (2 total).
    for (const count of [4, 8] as const) {
      const prepared = AutoMovieGeometryModelLod.prepare({
        model: repeatedModel(count, true),
        errors: [0.03, 0.12],
        expectedUses: 6,
        minUses: 2,
      });
      assert.equal(prepared.eligible, true);
      assert.equal(prepared.uniquePartCount, 2);
      assert.equal(prepared.uniquePartsReduced, 2);
      assert.ok(prepared.tiers.length >= 1);
      for (const tier of prepared.tiers) {
        assert.ok(tier.reducedTriangles < tier.originalTriangles);
        assert.ok(tier.reducedBytes < tier.originalBytes);
        assert.equal(tier.reducedPartCount, count);
        // Skinned part remains untouched bit-for-bit.
        const origSkin = prepared.original.parts.find((p) => p.id === "hero_skin")!;
        const tierSkin = tier.model.parts.find((p) => p.id === "hero_skin")!;
        assert.equal(tierSkin.geometry, origSkin.geometry);
      }
    }
  });

  test("selects certified tiers deterministically across views, telephoto, zoom spans, exact passes, and edit/undo", () => {
    const model = repeatedModel(4);
    const prepared = AutoMovieGeometryModelLod.prepare({
      model,
      errors: [0.02, 0.1],
      expectedUses: 8,
    });
    assert.equal(prepared.eligible, true);
    assert.equal(prepared.tiers.length, 2);

    const nearView: AutoMovieGeometryModelLod.IView = {
      projection: "perspective",
      focalLengthX: 1000,
      focalLengthY: 1000,
      minDepth: 5,
      maxExtentX: 10,
      maxExtentY: 2,
      maxPixelError: 0.5,
    };
    const midView: AutoMovieGeometryModelLod.IView = {
      projection: "perspective",
      focalLengthX: 1000,
      focalLengthY: 1000,
      minDepth: 80,
      maxExtentX: 10,
      maxExtentY: 2,
      maxPixelError: 0.5,
    };
    const farView: AutoMovieGeometryModelLod.IView = {
      projection: "perspective",
      focalLengthX: 1000,
      focalLengthY: 1000,
      minDepth: 600,
      maxExtentX: 10,
      maxExtentY: 2,
      maxPixelError: 0.5,
    };
    const telephotoFar: AutoMovieGeometryModelLod.IView = {
      ...farView,
      focalLengthX: 40000,
      focalLengthY: 40000,
    };

    const nearSel = AutoMovieGeometryModelLod.select(prepared, nearView);
    const midSel = AutoMovieGeometryModelLod.select(prepared, midView);
    const farSel = AutoMovieGeometryModelLod.select(prepared, farView);
    const teleSel = AutoMovieGeometryModelLod.select(prepared, telephotoFar);

    assert.equal(nearSel.tierIndex, null);
    assert.equal(nearSel.reason, "fallback_full");
    assert.equal(midSel.tierIndex, 0);
    assert.equal(farSel.tierIndex, 1);
    assert.ok(farSel.triangles < midSel.triangles);
    assert.ok(midSel.triangles < nearSel.triangles);
    assert.equal(teleSel.tierIndex, null);
    assert.equal(teleSel.reason, "fallback_full");

    // Zoom-between-choices span: must satisfy EVERY view in the span -> falls back to full.
    const zoomSpan = AutoMovieGeometryModelLod.select(prepared, [farView, nearView]);
    assert.equal(zoomSpan.tierIndex, null);
    assert.equal(zoomSpan.model, model);

    // A/B/A permutation and reverse order produce identical deterministic results.
    assert.deepEqual(AutoMovieGeometryModelLod.select(prepared, farView), farSel);
    assert.deepEqual(AutoMovieGeometryModelLod.select(prepared, nearView), nearSel);
    assert.deepEqual(AutoMovieGeometryModelLod.select(prepared, farView), farSel);

    // Exact passes (picking/contact/collision) and missing depth always return original.
    assert.equal(
      AutoMovieGeometryModelLod.select(prepared, { ...farView, requireExact: true }).tierIndex,
      null,
    );
    assert.equal(
      AutoMovieGeometryModelLod.select(prepared, { ...farView, minDepth: 0 }).tierIndex,
      null,
    );

    // Edit changes digest; undo restores identical digest.
    const editedPart = {
      ...model.parts[0]!,
      transform: { ...identity(), translation: { x: 0.5, y: 0, z: 0 } },
    };
    const edited = AutoMovieGeometryModelLod.prepare({
      model: { ...model, parts: [editedPart, ...model.parts.slice(1)] },
      errors: [0.02, 0.1],
      expectedUses: 8,
    });
    assert.notEqual(edited.digest, prepared.digest);
    const undone = AutoMovieGeometryModelLod.prepare({
      model,
      errors: [0.02, 0.1],
      expectedUses: 8,
    });
    assert.equal(undone.digest, prepared.digest);
  });
});
