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

    // Single-use control MUST refuse baking, even if caller passes minUses: 1 or NaN.
    for (const minUses of [undefined, 1, NaN] as const) {
      const singleUse = AutoMovieGeometryProxySource.prepare({
        model,
        expectedUses: 1,
        ...(minUses !== undefined && { minUses }),
        estimatedBakeBytes: 16384,
        estimatedAtlasBytes: 16384,
      });
      assert.equal(singleUse.eligible, false);
      assert.equal(singleUse.reason, "unprofitable");
    }

    // Invalid / zero / negative / NaN cost estimates MUST be rejected.
    for (const badCost of [
      { estimatedBakeBytes: 0, estimatedAtlasBytes: 0 },
      { estimatedBakeBytes: -10, estimatedAtlasBytes: 8192 },
      { estimatedBakeBytes: NaN, estimatedAtlasBytes: 8192 },
      { estimatedBakeBytes: 8192, estimatedAtlasBytes: 8192, referenceGeometryBytes: NaN },
      { estimatedBakeBytes: 8192, estimatedAtlasBytes: 8192, referenceGeometryBytes: -1 },
    ]) {
      const invalid = AutoMovieGeometryProxySource.prepare({
        model,
        expectedUses: 12,
        ...badCost,
      });
      assert.equal(invalid.eligible, false);
      assert.equal(invalid.reason, "cost_unprofitable");
    }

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
      bakedProjection: "perspective",
      projection: "perspective",
      focalLengthX: 1000,
      focalLengthY: 1000,
      bakedDepth: 100,
      minDepth: 100,
      bakedDirection: { x: 0, y: 0, z: 1 },
      bakedUp: { x: 0, y: 1, z: 0 },
      viewDirection: { x: 0, y: 0, z: 1 },
      viewUp: { x: 0, y: 1, z: 0 },
      bakedSourceDigest: source.digest,
      bakedLightingDigest: "light_v1",
      lightingDigest: "light_v1",
      maxParallaxPixels: 0.5,
    };

    // Exact baked direction, roll, and depth certifies with 0 angle and 0 parallax.
    const exact = AutoMovieGeometryProxySource.certifyView(source, baseView);
    assert.equal(exact.certified, true);
    assert.equal(exact.angleDegrees, 0);
    assert.equal(exact.parallaxPixels, 0);

    // Exact inclusive 0.5 deg canonical boundary passes with generous pixel budget.
    const rad05: number = (0.5 * Math.PI) / 180;
    const atBoundary = AutoMovieGeometryProxySource.certifyView(source, {
      ...baseView,
      maxParallaxPixels: 100,
      viewDirection: { x: Math.sin(rad05), y: 0, z: Math.cos(rad05) },
    });
    assert.equal(atBoundary.certified, true);
    assert.ok(atBoundary.angleDegrees <= 0.5);

    // Just above canonical 0.5 deg (0.51 deg) fails closed.
    const rad051: number = (0.51 * Math.PI) / 180;
    const justAbove = AutoMovieGeometryProxySource.certifyView(source, {
      ...baseView,
      maxParallaxPixels: 100,
      viewDirection: { x: Math.sin(rad051), y: 0, z: Math.cos(rad051) },
    });
    assert.equal(justAbove.certified, false);
    assert.equal(justAbove.reason, "angle_exceeded");

    // Relaxed override (> 0.5 deg, e.g. 1.0 deg) MUST be rejected; tighter override (0.2 deg) is honored.
    const rad04: number = (0.4 * Math.PI) / 180;
    const relaxedOverride = AutoMovieGeometryProxySource.certifyView(source, {
      ...baseView,
      maxAngleDegrees: 1.0,
      maxParallaxPixels: 100,
      viewDirection: { x: Math.sin(rad04), y: 0, z: Math.cos(rad04) },
    });
    assert.equal(relaxedOverride.certified, false);
    assert.equal(relaxedOverride.reason, "invalid_view");

    const tighterFail = AutoMovieGeometryProxySource.certifyView(source, {
      ...baseView,
      maxAngleDegrees: 0.2,
      maxParallaxPixels: 100,
      viewDirection: { x: Math.sin(rad04), y: 0, z: Math.cos(rad04) },
    });
    assert.equal(tighterFail.certified, false);
    assert.equal(tighterFail.reason, "angle_exceeded");

    const rad015: number = (0.15 * Math.PI) / 180;
    const tighterPass = AutoMovieGeometryProxySource.certifyView(source, {
      ...baseView,
      maxAngleDegrees: 0.2,
      viewDirection: { x: Math.sin(rad015), y: 0, z: Math.cos(rad015) },
    });
    assert.equal(tighterPass.certified, true);

    // On-axis camera translation (exact 0 deg direction & roll) changes front/rear magnification:
    // baked at 100 m, viewed at 10 m produces nonzero parallax (~9.1 px) > 0.5 px and MUST fail.
    const onAxisZoom = AutoMovieGeometryProxySource.certifyView(source, {
      ...baseView,
      bakedDepth: 100,
      minDepth: 10,
    });
    assert.equal(onAxisZoom.certified, false);
    assert.equal(onAxisZoom.reason, "parallax_exceeded");
    assert.equal(onAxisZoom.angleDegrees, 0);
    assert.ok(onAxisZoom.parallaxPixels > 0.5);

    // Small on-axis translation at far depth (100 m -> 102 m) certifies with tiny nonzero parallax.
    const smallOnAxis = AutoMovieGeometryProxySource.certifyView(source, {
      ...baseView,
      bakedDepth: 100,
      minDepth: 102,
    });
    assert.equal(smallOnAxis.certified, true);
    assert.ok(smallOnAxis.parallaxPixels > 0 && smallOnAxis.parallaxPixels <= 0.5);

    // Missing bakedDepth in perspective fails closed ("no_depth_bound").
    const { bakedDepth: _omitted, ...noBakedDepthView } = baseView;
    assert.equal(
      AutoMovieGeometryProxySource.certifyView(source, noBakedDepthView).reason,
      "no_depth_bound",
    );

    // Projection mismatch (orthographic bake vs perspective view) fails closed.
    assert.equal(
      AutoMovieGeometryProxySource.certifyView(source, {
        ...baseView,
        bakedProjection: "orthographic",
      }).reason,
      "projection_mismatch",
    );

    // Pure camera roll (exact 0 deg direction change, 0.6 deg roll) fails angle_exceeded.
    const roll06: number = (0.6 * Math.PI) / 180;
    const rolledExceed = AutoMovieGeometryProxySource.certifyView(source, {
      ...baseView,
      maxParallaxPixels: 100,
      viewUp: { x: Math.sin(roll06), y: Math.cos(roll06), z: 0 },
    });
    assert.equal(rolledExceed.certified, false);
    assert.equal(rolledExceed.reason, "angle_exceeded");

    // Near roll within 0.4 deg still produces nonzero roll parallax > 0.5 px at close depth.
    const nearRoll = AutoMovieGeometryProxySource.certifyView(source, {
      ...baseView,
      bakedDepth: 10,
      minDepth: 10,
      viewUp: { x: Math.sin(rad04), y: Math.cos(rad04), z: 0 },
    });
    assert.equal(nearRoll.certified, false);
    assert.equal(nearRoll.reason, "parallax_exceeded");
    assert.ok(nearRoll.parallaxPixels > 0.5);

    // Invalid focal inputs (0, negative, NaN) and degenerate up vector fail closed.
    for (const badFocal of [0, -100, NaN, Infinity] as const) {
      assert.equal(
        AutoMovieGeometryProxySource.certifyView(source, { ...baseView, focalLengthX: badFocal }).reason,
        "invalid_view",
      );
      assert.equal(
        AutoMovieGeometryProxySource.certifyView(source, { ...baseView, focalLengthY: badFocal }).reason,
        "invalid_view",
      );
    }
    assert.equal(
      AutoMovieGeometryProxySource.certifyView(source, {
        ...baseView,
        viewUp: { x: 0, y: 0, z: 1 }, // parallel to viewDirection
      }).reason,
      "invalid_view",
    );

    // Near angular parallax fails closed.
    const parallaxExceeded = AutoMovieGeometryProxySource.certifyView(source, {
      ...baseView,
      bakedDepth: 10,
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
