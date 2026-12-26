import type {
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieRenderTarget,
  IAutoMovieTextureReference,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryFilmShading } from "./AutoMovieGeometryFilmShading";
import { AutoMovieGeometryPicture } from "./AutoMovieGeometryPicture";
import { AutoMovieGeometryRenderMaterial } from "./AutoMovieGeometryRenderMaterial";
import { AutoMovieGeometryRenderTarget } from "./AutoMovieGeometryRenderTarget";
import { AutoMovieGeometryRenderTexture } from "./AutoMovieGeometryRenderTexture";

describe("AutoMovieGeometryRenderTexture", (): void => {
  test("bindingAsset, normalizeBinding, and autoMovieSurfaceFeedWidth handle unrelated sizes and bindings", (): void => {
    const ref: IAutoMovieTextureReference = {
      asset: "tex-b",
      texCoord: 1,
      colorSpace: "linear",
    };
    assert.equal(AutoMovieGeometryRenderTexture.bindingAsset("tex-a"), "tex-a");
    assert.equal(AutoMovieGeometryRenderTexture.bindingAsset(ref), "tex-b");

    const normalized = AutoMovieGeometryRenderTexture.normalizeBinding("tex-a", "srgb");
    assert.deepEqual(normalized, { asset: "tex-a", texCoord: 0, colorSpace: "srgb" });
    assert.strictEqual(AutoMovieGeometryRenderTexture.normalizeBinding(ref, "srgb"), ref);

    assert.equal(
      AutoMovieGeometryRenderTexture.autoMovieSurfaceFeedWidth(
        { pixels: 200, width: 0.5, height: 0.25 },
        4,
        2,
      ),
      800,
    );
    // Sliver box clamps to minimum positive width of 1 pixel.
    assert.equal(
      AutoMovieGeometryRenderTexture.autoMovieSurfaceFeedWidth(
        { pixels: 10, width: 1e-6, height: 1 },
        1,
        10,
      ),
      1,
    );
  });
});

describe("AutoMovieGeometryRenderMaterial", (): void => {
  test("alphaMode, defaultMaterial, and resolveMaterial handle unrelated records and conflicts", (): void => {
    assert.equal(AutoMovieGeometryRenderMaterial.alphaMode({ opacity: 1 }), "opaque");
    assert.equal(AutoMovieGeometryRenderMaterial.alphaMode({ opacity: 0.5 }), "blend");
    assert.equal(
      AutoMovieGeometryRenderMaterial.alphaMode({ alphaMode: "mask", opacity: 0.2 }),
      "mask",
    );

    const def = AutoMovieGeometryRenderMaterial.defaultMaterial();
    assert.ok(def.metallic >= 0 && def.metallic <= 1);
    assert.ok(def.roughness >= 0 && def.roughness <= 1);
    assert.ok(def.baseColor !== undefined);

    const matA: IAutoMovieMaterial = {
      id: "stone",
      name: "stone",
      baseColor: { r: 0.4, g: 0.4, b: 0.4, a: 1, hex: null },
      roughness: 0.7,
      metallic: 0,
      emissive: null,
      opacity: 1,
      baseColorTexture: null,
    };
    const matAOtherOrder: IAutoMovieMaterial = {
      baseColorTexture: null,
      opacity: 1,
      emissive: null,
      metallic: 0,
      roughness: 0.7,
      baseColor: { hex: null, a: 1, b: 0.4, g: 0.4, r: 0.4 },
      name: "stone",
      id: "stone",
    };
    const matConflict: IAutoMovieMaterial = { ...matA, roughness: 0.2 };
    const stubModel = (id: string, materials: IAutoMovieMaterial[]): IAutoMovieModel =>
      ({ id, materials }) as unknown as IAutoMovieModel;

    assert.deepEqual(
      AutoMovieGeometryRenderMaterial.resolveMaterial({
        material: "stone",
        models: [stubModel("m2", [matAOtherOrder]), stubModel("m1", [matA])],
      }),
      matA,
    );
    assert.throws(() =>
      AutoMovieGeometryRenderMaterial.resolveMaterial({
        material: "missing",
        models: [stubModel("m1", [matA])],
      }),
    );
    assert.throws(() =>
      AutoMovieGeometryRenderMaterial.resolveMaterial({
        material: "stone",
        models: [stubModel("m1", [matA]), stubModel("m2", [matConflict])],
      }),
    );
  });
});

describe("AutoMovieGeometryPicture", (): void => {
  test("isRawSha256, utf8Bytes, digestAutoMovieBytes, and encodeAutoMoviePng verify exact formats and rejections", (): void => {
    const emptyHash: string =
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
    assert.equal(AutoMovieGeometryPicture.isRawSha256(emptyHash), true);
    assert.equal(AutoMovieGeometryPicture.isRawSha256(emptyHash.toUpperCase()), false);
    assert.equal(AutoMovieGeometryPicture.isRawSha256(`sha256:${emptyHash}`), false);
    assert.equal(AutoMovieGeometryPicture.isRawSha256("abc"), false);
    assert.equal(AutoMovieGeometryPicture.isRawSha256(null), false);

    assert.equal(
      AutoMovieGeometryPicture.digestAutoMovieBytes(new Uint8Array(0)),
      `sha256:${emptyHash}`,
    );
    const bytes: number[] = AutoMovieGeometryPicture.utf8Bytes("A\u00e9\u{1F600}\uD800");
    assert.deepEqual(bytes, [0x41, 0xc3, 0xa9, 0xf0, 0x9f, 0x98, 0x80, 0xef, 0xbf, 0xbd]);
    assert.notEqual(
      AutoMovieGeometryPicture.digestAutoMovieBytes(new Uint8Array(bytes)),
      `sha256:${emptyHash}`,
    );

    for (const channels of [1, 2, 3, 4] as const) {
      const encoded: string = AutoMovieGeometryPicture.encodeAutoMoviePng({
        width: 2,
        height: 3,
        channels,
        pixels: new Uint8Array(2 * 3 * channels).fill(128),
      });
      // Base64 of PNG 8-byte signature starts with "iVBORw0KGgo".
      assert.ok(encoded.startsWith("iVBORw0KGgo"));
    }
    assert.throws(() =>
      AutoMovieGeometryPicture.encodeAutoMoviePng({
        width: 0,
        height: 2,
        channels: 3,
        pixels: new Uint8Array(0),
      }),
    );
    assert.throws(() =>
      AutoMovieGeometryPicture.encodeAutoMoviePng({
        width: 2,
        height: 2,
        channels: 4,
        pixels: new Uint8Array(3),
      }),
    );
  });
});

describe("AutoMovieGeometryFilmShading", (): void => {
  test("spherical basis, grid, probe projection, irradiance lookup, slice visibility, and volume sampling hold across axes and scales", (): void => {
    const basisZ: number[] = AutoMovieGeometryFilmShading.autoMovieSphericalBasis(0, 0, 1);
    const basisX: number[] = AutoMovieGeometryFilmShading.autoMovieSphericalBasis(1, 0, 0);
    assert.equal(basisZ.length, 9);
    assert.ok(Math.abs(basisZ[0]! - 0.282095) < 1e-6);
    assert.ok(Math.abs(basisZ[2]! - 0.488603) < 1e-6);
    assert.ok(Math.abs(basisX[3]! - 0.488603) < 1e-6);

    const grid = AutoMovieGeometryFilmShading.autoMovieIrradianceGrid({
      layer: 1,
      revision: "r1",
      min: { x: -1, y: 0, z: 2 },
      max: { x: 1, y: 0.5, z: 3 },
      spacing: 0.5,
    });
    assert.deepEqual(grid.counts, { x: 5, y: 2, z: 3 });
    assert.equal(grid.positions.length, 30);

    // Uniform 1 W/(sr*m^2) radiance cube gives irradiance pi lux in every direction.
    const size: number = 4;
    const cubeAxes = [
      { forward: { x: 1, y: 0, z: 0 }, right: { x: 0, y: 0, z: -1 }, up: { x: 0, y: 1, z: 0 } },
      { forward: { x: -1, y: 0, z: 0 }, right: { x: 0, y: 0, z: 1 }, up: { x: 0, y: 1, z: 0 } },
      { forward: { x: 0, y: 1, z: 0 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 0, z: -1 } },
      { forward: { x: 0, y: -1, z: 0 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 0, z: 1 } },
      { forward: { x: 0, y: 0, z: 1 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } },
      { forward: { x: 0, y: 0, z: -1 }, right: { x: -1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } },
    ] as const;
    const cubeFaces = (back: boolean) =>
      cubeAxes.map((axes) => ({
        ...axes,
        radiance: new Float32Array(size * size * 4).fill(1),
        backFaces: new Uint8Array(size * size).fill(back ? 1 : 0),
      }));
    const openProbe = AutoMovieGeometryFilmShading.projectAutoMovieIrradianceProbe({
      size,
      faces: cubeFaces(false),
    });
    assert.equal(openProbe.valid, true);
    for (const normal of [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 5, z: 0 },
      { x: -1, y: 2, z: -3 },
    ]) {
      const irr = AutoMovieGeometryFilmShading.autoMovieIrradianceOf(openProbe, normal);
      for (const ch of irr) assert.ok(Math.abs(ch - Math.PI) < 0.05, `${ch} vs pi`);
    }

    const insideProbe = AutoMovieGeometryFilmShading.projectAutoMovieIrradianceProbe({
      size,
      faces: cubeFaces(true),
    });
    assert.equal(insideProbe.valid, false);
    assert.throws(() =>
      AutoMovieGeometryFilmShading.projectAutoMovieIrradianceProbe({
        size: 0,
        faces: [],
      }),
    );

    // Volume sampling blends valid probes and returns [0, 0, 0] when none are valid.
    const validSample = AutoMovieGeometryFilmShading.sampleAutoMovieIrradianceVolume({
      volume: {
        min: { x: 0, y: 0, z: 0 },
        spacing: 1,
        counts: { x: 2, y: 1, z: 1 },
        probes: [openProbe, insideProbe],
      },
      point: { x: 0.5, y: 0, z: 0 },
      normal: { x: 0, y: 1, z: 0 },
    });
    assert.ok(Math.abs(validSample[0] - Math.PI) < 0.05);
    const emptySample = AutoMovieGeometryFilmShading.sampleAutoMovieIrradianceVolume({
      volume: {
        min: { x: 0, y: 0, z: 0 },
        spacing: 1,
        counts: { x: 1, y: 1, z: 1 },
        probes: [insideProbe],
      },
      point: { x: 5, y: 5, z: 5 },
      normal: { x: 0, y: 1, z: 0 },
    });
    assert.deepEqual(emptySample, [0, 0, 0]);

    // Slice visibility: full open hemisphere facing view is 1; fully occluded is 0.
    assert.ok(
      Math.abs(
        AutoMovieGeometryFilmShading.autoMovieSliceVisibility(0, 1, -Math.PI / 2, Math.PI / 2) - 1,
      ) < 1e-12,
    );
    assert.ok(
      Math.abs(AutoMovieGeometryFilmShading.autoMovieSliceVisibility(0, 1, 0, 0)) < 1e-12,
    );

    // Non-finite, non-positive, and non-integer boundary guards.
    assert.throws(() =>
      AutoMovieGeometryFilmShading.autoMovieIrradianceGrid({
        layer: 1,
        revision: "r1",
        min: { x: 0, y: 0, z: 0 },
        max: { x: 1, y: 1, z: 1 },
        spacing: 0,
      }),
      RangeError,
    );
    assert.throws(() =>
      AutoMovieGeometryFilmShading.autoMovieIrradianceGrid({
        layer: 1,
        revision: "r1",
        min: { x: 2, y: 0, z: 0 },
        max: { x: 1, y: 1, z: 1 },
        spacing: 0.5,
      }),
      RangeError,
    );
    assert.throws(() =>
      AutoMovieGeometryFilmShading.autoMovieIrradianceGrid({
        layer: 1,
        revision: "r1",
        min: { x: Number.NaN, y: 0, z: 0 },
        max: { x: 1, y: 1, z: 1 },
        spacing: 0.5,
      }),
      RangeError,
    );
    assert.deepEqual(
      AutoMovieGeometryFilmShading.autoMovieIrradianceOf(openProbe, { x: 0, y: 0, z: 0 }),
      [0, 0, 0],
    );
    assert.deepEqual(
      AutoMovieGeometryFilmShading.autoMovieIrradianceOf(openProbe, { x: Number.NaN, y: 1, z: 0 }),
      [0, 0, 0],
    );
    assert.throws(() =>
      AutoMovieGeometryFilmShading.projectAutoMovieIrradianceProbe({
        size: 1.5,
        faces: cubeFaces(false),
      }),
    );
    assert.throws(() =>
      AutoMovieGeometryFilmShading.projectAutoMovieIrradianceProbe({
        size: Number.NaN,
        faces: cubeFaces(false),
      }),
    );
    assert.deepEqual(
      AutoMovieGeometryFilmShading.sampleAutoMovieIrradianceVolume({
        volume: {
          min: { x: 0, y: 0, z: 0 },
          spacing: 0,
          counts: { x: 1, y: 1, z: 1 },
          probes: [openProbe],
        },
        point: { x: 0, y: 0, z: 0 },
        normal: { x: 0, y: 1, z: 0 },
      }),
      [0, 0, 0],
    );
    assert.deepEqual(
      AutoMovieGeometryFilmShading.sampleAutoMovieIrradianceVolume({
        volume: {
          min: { x: 0, y: 0, z: 0 },
          spacing: 1,
          counts: { x: 1, y: 1, z: 1 },
          probes: [openProbe],
        },
        point: { x: Number.NaN, y: 0, z: 0 },
        normal: { x: 0, y: 1, z: 0 },
      }),
      [0, 0, 0],
    );
  });
});

describe("AutoMovieGeometryRenderTarget", (): void => {
  test("digest, FNV-1a hash, id comparison, assets ordering, seal, compare, and summary hold across targets", (): void => {
    const emptySha: string =
      "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
    assert.equal(AutoMovieGeometryRenderTarget.autoMovieRenderDigest(""), emptySha);
    assert.equal(AutoMovieGeometryRenderTarget.autoMovieRenderHash32(""), 0x811c9dc5);
    assert.equal(AutoMovieGeometryRenderTarget.autoMovieRenderHash32("a"), 0xe40c292c);

    assert.equal(AutoMovieGeometryRenderTarget.compareAutoMovieRenderIds("a", "b"), -1);
    assert.equal(AutoMovieGeometryRenderTarget.compareAutoMovieRenderIds("b", "a"), 1);
    assert.equal(AutoMovieGeometryRenderTarget.compareAutoMovieRenderIds("x", "x"), 0);

    const dA: string = `sha256:${"a".repeat(64)}`;
    const dB: string = `sha256:${"b".repeat(64)}`;
    const assets = AutoMovieGeometryRenderTarget.autoMovieRenderTargetAssets({
      "z.png": dB,
      "a.png": dA,
    });
    assert.deepEqual(assets, [
      { path: "a.png", digest: dA },
      { path: "z.png", digest: dB },
    ]);

    const mkTarget = (width: number): IAutoMovieRenderTarget =>
      AutoMovieGeometryRenderTarget.sealAutoMovieRenderTarget({
        renderer: { api: "webgl2", vendor: "v", device: "d" },
        settings: {
          width,
          height: 360,
          pixelRatio: 1,
          shadowType: "none",
          toneMapping: "none",
          exposure: 1,
        },
        assets,
        textureDigest: `sha256:${"0".repeat(64)}`,
      });
    const t1 = mkTarget(640);
    const t2 = mkTarget(1280);
    assert.deepEqual(
      AutoMovieGeometryRenderTarget.compareAutoMovieRenderTarget({ reported: t1, current: t1 }),
      { fresh: true, drift: [] },
    );
    const diff = AutoMovieGeometryRenderTarget.compareAutoMovieRenderTarget({
      reported: t1,
      current: t2,
    });
    assert.equal(diff.fresh, false);
    assert.equal(diff.drift.length, 1);
    const summary: string = AutoMovieGeometryRenderTarget.autoMovieRenderTargetSummary({
      reported: t1,
      current: t2,
    });
    assert.ok(summary.includes(t1.digest) && summary.includes(t2.digest));

    // Reject NaN, Infinity, and fractional dimensions/ratios cleanly.
    for (const badSettings of [
      { width: Number.NaN, height: 360, pixelRatio: 1, exposure: 1 },
      { width: 640.5, height: 360, pixelRatio: 1, exposure: 1 },
      { width: 640, height: 360, pixelRatio: Number.NaN, exposure: 1 },
      { width: 640, height: 360, pixelRatio: 1, exposure: Infinity },
    ] as const) {
      assert.throws(() =>
        AutoMovieGeometryRenderTarget.sealAutoMovieRenderTarget({
          renderer: { api: "webgl2", vendor: "v", device: "d" },
          settings: {
            ...badSettings,
            shadowType: "none",
            toneMapping: "none",
          },
          assets,
          textureDigest: `sha256:${"0".repeat(64)}`,
        }),
      );
    }
  });
});
