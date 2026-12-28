import type { IAutoMovieMesh, IAutoMovieModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { identity } from "../internal/rigid-transforms/transform/identity";
import { AutoMovieGeometryProxySource } from "./AutoMovieGeometryProxySource";

function denseMesh(rings: number, spokes: number): IAutoMovieMesh {
  const positions: number[] = [0, 1, 0];
  const normals: number[] = [0, 1, 0];
  for (let i: number = 1; i < rings; ++i) {
    for (let k: number = 0; k < spokes; ++k) {
      const down: number = (i / rings) * Math.PI;
      const round: number = (k / spokes) * 2 * Math.PI;
      const nx: number = Math.sin(down) * Math.cos(round);
      const ny: number = Math.cos(down);
      const nz: number = Math.sin(down) * Math.sin(round);
      positions.push(nx, ny, nz);
      normals.push(nx, ny, nz);
    }
  }
  positions.push(0, -1, 0);
  normals.push(0, -1, 0);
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
    uvs: null,
    indices: new Uint16Array(indices),
    skin: null,
  };
}

function propModel(skinned: boolean = false): IAutoMovieModel {
  const mesh = denseMesh(20, 40);
  return {
    id: "statue",
    name: "Statue",
    origin: "generated",
    parts: [
      {
        id: "body",
        name: "body",
        material: "stone",
        attachedBone: null,
        geometry: {
          type: "mesh",
          mesh: skinned
            ? {
                ...mesh,
                skin: {
                  joints: ["root"],
                  boneIndices: new Uint16Array((mesh.positions.length / 3) * 4),
                  weights: new Float32Array((mesh.positions.length / 3) * 4).fill(1),
                },
              }
            : mesh,
        },
        transform: identity(),
      },
    ],
    materials: [
      {
        id: "stone",
        name: "stone",
        baseColor: { r: 0.6, g: 0.6, b: 0.6, a: 1, hex: "#999999" },
        baseColorTexture: null,
        emissive: null,
        metallic: 0,
        roughness: 0.9,
        opacity: 1,
      },
    ],
    images: [],
    body: null,
    affordances: [],
    asset: null,
  };
}

describe("AutoMovieGeometryProxySource (#8764)", () => {
  test("refuses single-use, cost-unprofitable, and dynamically deformed models while certifying profitable sources", () => {
    const model = propModel(false);

    // Single-use control MUST refuse baking.
    const singleUse = AutoMovieGeometryProxySource.prepare({
      model,
      expectedUses: 1,
      estimatedBakeBytes: 16384,
      estimatedAtlasBytes: 16384,
    });
    assert.equal(singleUse.eligible, false);
    assert.equal(singleUse.reason, "unprofitable");

    // Cost-unprofitable against a smaller reduced mesh MUST refuse baking.
    const costLoss = AutoMovieGeometryProxySource.prepare({
      model,
      expectedUses: 4,
      estimatedBakeBytes: 65536,
      estimatedAtlasBytes: 65536,
      estimatedUploadBytes: 32768,
      referenceGeometryBytes: 4096,
    });
    assert.equal(costLoss.eligible, false);
    assert.equal(costLoss.reason, "cost_unprofitable");
    assert.ok(costLoss.amortizedSavingsBytes <= 0);

    // Dynamically deformed skinned model refuses static proxy.
    const skinned = AutoMovieGeometryProxySource.prepare({
      model: propModel(true),
      expectedUses: 16,
      estimatedBakeBytes: 4096,
      estimatedAtlasBytes: 4096,
    });
    assert.equal(skinned.eligible, false);
    assert.equal(skinned.reason, "dynamic_deformation");

    // Profitable multi-use rigid model scales amortized savings cleanly across N=8 and 2N=16.
    const n8 = AutoMovieGeometryProxySource.prepare({
      model,
      expectedUses: 8,
      estimatedBakeBytes: 8192,
      estimatedAtlasBytes: 8192,
      estimatedUploadBytes: 4096,
    });
    const n16 = AutoMovieGeometryProxySource.prepare({
      model,
      expectedUses: 16,
      estimatedBakeBytes: 8192,
      estimatedAtlasBytes: 8192,
      estimatedUploadBytes: 4096,
    });
    assert.equal(n8.eligible, true);
    assert.equal(n16.eligible, true);
    assert.ok(n8.amortizedSavingsBytes > 0);
    assert.ok(n16.amortizedSavingsBytes > n8.amortizedSavingsBytes);
    assert.ok(n8.depthThickness >= 2);
  });

  test("retains exact geometry for non-beauty passes, angle/parallax/relighting/alpha/temporal violations, and edit invalidation", () => {
    const model = propModel(false);
    const source = AutoMovieGeometryProxySource.prepare({
      model,
      expectedUses: 12,
      estimatedBakeBytes: 8192,
      estimatedAtlasBytes: 8192,
    });
    assert.equal(source.eligible, true);

    const baseView: AutoMovieGeometryProxySource.IView = {
      pass: "beauty",
      projection: "perspective",
      focalLengthX: 1000,
      focalLengthY: 1000,
      minDepth: 100,
      bakedDirection: { x: 0, y: 0, z: 1 },
      viewDirection: { x: 0, y: 0, z: 1 },
      bakedSourceDigest: source.digest,
      bakedLightingDigest: "light_v1",
      lightingDigest: "light_v1",
      maxParallaxPixels: 0.5,
    };

    // Exact baked direction certifies with 0 angle and 0 parallax.
    const exact = AutoMovieGeometryProxySource.certifyView(source, baseView);
    assert.equal(exact.certified, true);
    assert.equal(exact.angleDegrees, 0);
    assert.equal(exact.parallaxPixels, 0);

    // Small angle within canonical 0.5 deg and parallax limit certifies.
    const rad04: number = (0.4 * Math.PI) / 180;
    const withinAngle = AutoMovieGeometryProxySource.certifyView(source, {
      ...baseView,
      viewDirection: { x: Math.sin(rad04), y: 0, z: Math.cos(rad04) },
    });
    assert.equal(withinAngle.certified, true);
    assert.ok(withinAngle.angleDegrees <= 0.5);
    assert.ok(withinAngle.parallaxPixels <= 0.5);

    // Angle above canonical 0.5 deg fails closed.
    const rad06: number = (0.6 * Math.PI) / 180;
    const angleExceeded = AutoMovieGeometryProxySource.certifyView(source, {
      ...baseView,
      viewDirection: { x: Math.sin(rad06), y: 0, z: Math.cos(rad06) },
    });
    assert.equal(angleExceeded.certified, false);
    assert.equal(angleExceeded.reason, "angle_exceeded");

    // Near distance exceeds parallax even within 0.5 deg.
    const parallaxExceeded = AutoMovieGeometryProxySource.certifyView(source, {
      ...baseView,
      minDepth: 10,
      viewDirection: { x: Math.sin(rad04), y: 0, z: Math.cos(rad04) },
    });
    assert.equal(parallaxExceeded.certified, false);
    assert.equal(parallaxExceeded.reason, "parallax_exceeded");

    // All non-beauty passes retain exact geometry.
    for (const pass of [
      "shadow",
      "probe",
      "reflection",
      "mask",
      "flow",
      "collision",
      "exchange",
    ] as const) {
      const check = AutoMovieGeometryProxySource.certifyView(source, {
        ...baseView,
        pass,
      });
      assert.equal(check.certified, false, `pass=${pass}`);
      assert.equal(check.reason, "unsupported_pass", `pass=${pass}`);
    }

    // Panorama, exact pass, missing depth, relighting, alpha, and temporal discontinuity all fail closed.
    assert.equal(
      AutoMovieGeometryProxySource.certifyView(source, { ...baseView, projection: "panorama" }).reason,
      "unsupported_view",
    );
    assert.equal(
      AutoMovieGeometryProxySource.certifyView(source, { ...baseView, requireExact: true }).reason,
      "unsupported_view",
    );
    assert.equal(
      AutoMovieGeometryProxySource.certifyView(source, { ...baseView, minDepth: 0 }).reason,
      "no_depth_bound",
    );
    assert.equal(
      AutoMovieGeometryProxySource.certifyView(source, { ...baseView, lightingDigest: "light_v2" }).reason,
      "relighting_changed",
    );
    assert.equal(
      AutoMovieGeometryProxySource.certifyView(source, { ...baseView, alphaUncertain: true }).reason,
      "alpha_uncertain",
    );
    assert.equal(
      AutoMovieGeometryProxySource.certifyView(source, { ...baseView, temporalDiscontinuity: true }).reason,
      "temporal_discontinuity",
    );

    // Source edit invalidates digest; undo restores original digest and re-certifies.
    const editedModel: IAutoMovieModel = {
      ...model,
      materials: [
        {
          ...model.materials[0]!,
          roughness: 0.2,
        },
      ],
    };
    const editedSource = AutoMovieGeometryProxySource.prepare({
      model: editedModel,
      expectedUses: 12,
      estimatedBakeBytes: 8192,
      estimatedAtlasBytes: 8192,
    });
    assert.notEqual(editedSource.digest, source.digest);
    assert.equal(
      AutoMovieGeometryProxySource.certifyView(editedSource, baseView).reason,
      "source_invalidated",
    );
    const undoneSource = AutoMovieGeometryProxySource.prepare({
      model,
      expectedUses: 12,
      estimatedBakeBytes: 8192,
      estimatedAtlasBytes: 8192,
    });
    assert.equal(undoneSource.digest, source.digest);
    assert.equal(
      AutoMovieGeometryProxySource.certifyView(undoneSource, baseView).certified,
      true,
    );
  });
});
