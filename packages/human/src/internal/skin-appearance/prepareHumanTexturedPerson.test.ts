import {
  AutoMovieGeometryMath,
  AutoMovieGeometryModelValidationOperations as Validation,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanParameters,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieMesh,
} from "@automovie/interface";
import { Buffer } from "node:buffer";
import assert from "node:assert/strict";
import { inflateSync } from "node:zlib";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import { locateHumanFaceLandmarks } from "../skin-relief/locateHumanFaceLandmarks";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import { F_AVERAGE } from "../test/people/F_AVERAGE";
import { M_AVERAGE } from "../test/people/M_AVERAGE";
import { prepareHumanMasterSurface } from "../test/skin-rig/prepareHumanMasterSurface";
import { HUMAN_IRIS_PALETTE } from "./HUMAN_IRIS_PALETTE";
import type { IHumanSkinSites } from "./IHumanSkinSites";
import type { IHumanTexturedSkin } from "./IHumanTexturedSkin";
import { findHumanConjunctiva } from "./findHumanConjunctiva";
import { paintHumanIris } from "./paintHumanIris";
import { prepareHumanLipTexels } from "./prepareHumanLipTexels";
import { prepareHumanSkinRegions } from "./prepareHumanSkinRegions";
import { prepareHumanTexturedSkin } from "./prepareHumanTexturedSkin";
import { weighHumanSkinSites } from "./weighHumanSkinSites";

const SIZE: number = 4096;

/** Pixels per metre of UMA's 0.16 mm facial texel. */
const FINE: number = 1 / 0.00016;

const AUTHOR: Pick<IAutoMovieHumanParameters, "appearance" | "pigmentation"> = {
  pigmentation: { melanin: 0.1, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "green" },
  appearance: {
    skin: {
      oiliness: 0.4, wrinkles: 0.5, seed: 3,
      freckles: { density: 4, diameterMm: 3, contrast: 1 },
      acne: { density: 2, diameterMm: 6, severity: 1 },
    },
  } as IAutoMovieHumanParameters["appearance"],
};

/** The delivered master of one generated person, dressed in its own skin. */
describe.each([["F_AVERAGE", F_AVERAGE], ["M_AVERAGE", M_AVERAGE]] as const)("%s", (_name, person) => {
  let skin: IAutoMovieHumanPreparedSkin;
  let drawn: IHumanTexturedSkin;
  let sites: IHumanSkinSites;
  let corners: ArrayLike<number>;
  let areas: Float64Array;
  let wall: Uint8Array;

  beforeAll((): void => {
    const { mesh, frames, options }: ReturnType<typeof prepareHumanMasterSurface> =
      prepareHumanMasterSurface(person);
    const identity: string = AutoMovieHumanPreparedSkin.identity(mesh, frames, options);
    const bytes: Uint8Array = AutoMovieHumanPreparedSkin.encode(
      AutoMovieHumanPreparedSkin.prepare(mesh, frames, options), identity, 15 * 1024 ** 2,
    );
    skin = AutoMovieHumanPreparedSkin.decode(bytes, identity, bytes.length);
    const buffers: ReturnType<typeof readPreparedMeshBuffers> = readPreparedMeshBuffers(skin.bodyMesh);
    corners = buffers?.indices ?? skin.bodyMesh.indices!;
    const at: ArrayLike<number> = buffers?.positions ?? skin.bodyMesh.positions;
    areas = Float64Array.from({ length: corners.length / 3 }, (_: unknown, t: number): number => {
      const [a, b, c]: number[] = [0, 1, 2].map((k: number): number => 3 * corners[3 * t + k]!);
      const u: number[] = [0, 1, 2].map((k: number): number => at[b! + k]! - at[a! + k]!);
      const v: number[] = [0, 1, 2].map((k: number): number => at[c! + k]! - at[a! + k]!);
      return Math.hypot(
        u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!,
      ) / 2;
    });
    wall = findHumanConjunctiva(skin, Array.from(at), corners);
    const face: IHumanFaceLandmarks | null = locateHumanFaceLandmarks(skin);
    assert.ok(face !== null);
    sites = weighHumanSkinSites(skin, prepareHumanSkinRegions(skin), face);
  }, 900_000);

  // Its reported duration is the cost of one commissioned skin.
  test("bakes one commissioned skin", (): void => {
    drawn = prepareHumanTexturedSkin(skin, AUTHOR, SIZE);
    assert.deepEqual(
      drawn.model.images!.map((image: IAutoMovieImage): string => image.id.split(".")[1]!).sort(),
      ["film", "grain", "iris", "marks", "nail", "oil", "relief"],
    );
  }, 600_000);

  test("delivers a valid model on the same surface", (): void => {
    const report: ReturnType<typeof Validation.validateModel> =
      Validation.validateModel({ model: drawn.model });
    assert.ok(report.success, JSON.stringify(report).slice(0, 2000));
    const split: IAutoMovieMesh = bodyOf(drawn);
    const indices: ArrayLike<number> = readPreparedMeshBuffers(split)?.indices ?? split.indices!;
    assert.equal(indices.length, corners.length);
    for (let i: number = 0; i < corners.length; ++i)
      if (drawn.sources[indices[i]!] !== corners[i]) assert.fail(`corner ${i} left its vertex`);
  }, 300_000);

  test("gives the face UMA's texel and folds no triangle", (): void => {
    const uvs: Float64Array = layout(drawn);
    let finest: number = 0;
    for (let t: number = 0; t < areas.length; ++t) {
      const p: Float64Array = uvs.subarray(6 * t, 6 * t + 6);
      const pixels: number =
        ((p[2]! - p[0]!) * (p[5]! - p[1]!) - (p[4]! - p[0]!) * (p[3]! - p[1]!)) / 2;
      // Single-precision coordinates move each corner by under a thousandth of a pixel.
      const slack: number = 0.002 * (
        Math.hypot(p[2]! - p[0]!, p[3]! - p[1]!) + Math.hypot(p[4]! - p[0]!, p[5]! - p[1]!) + 0.01
      );
      const full: number = areas[t]! * FINE * FINE;
      assert.ok(pixels > -slack, `triangle ${t} is folded`);
      assert.ok(pixels <= full + slack, `triangle ${t} outresolves the face`);
      if (full === 0 || !facial(sites.face, t)) continue;
      // xatlas admits a triangle whose normal keeps a cosine of 0.293 to its chart.
      assert.ok(pixels >= 0.293 * full - slack, `triangle ${t} is stretched`);
      finest = Math.max(finest, full > 4 ? pixels / full : 0);
    }
    assert.ok(finest > 0.99, `the finest facial triangle keeps ${finest} of the texel density`);
  });

  test("covers the face by the authored density and diameter", (): void => {
    const pixels: Uint8Array = read(drawn, bodyMaterial(drawn).baseColorTexture);
    const uvs: Float64Array = layout(drawn);
    let total: number = 0;
    const covered: [number, number] = [0, 0];
    for (let t: number = 0; t < areas.length; ++t) {
      if (!facial(sites.acne, t) || !facial(sites.freckle, t)) continue;
      // The share below is that of the whole area, so every texel counts. One
      // texel per triangle would add its own sampling error to the deviation.
      const inside: number[] = texels(uvs, t);
      const mean: [number, number] = [0, 0];
      for (const at of inside) {
        // Pigment alone darkens red, so red separates the two fields. The pores
        // take 0.0029 of the red and 0.0038 of the green on the mean of their tile.
        const freckle: number = (1 - decode(pixels[at]!) / (1 - 0.0029)) / (1 - 0.1588);
        mean[0] += freckle / inside.length;
        mean[1] +=
          (1 - decode(pixels[at + 1]!) / (1 - 0.0038) / (1 - freckle * (1 - 0.1183))) / (1 - 0.2381) / inside.length;
      }
      total += areas[t]!;
      covered[0] += areas[t]! * mean[0];
      covered[1] += areas[t]! * mean[1];
    }
    assert.ok(total > 0.01, `only ${total} m2 of face carries both fields`);
    // Discs scattered by a Poisson process of density `n` leave `exp(-n a)` bare
    // for the mean disc area `a`. Radii are log-uniform from `R / 3` to `R`.
    for (const [field, density, diameter] of [[0, 4, 3], [1, 2, 6]] as const) {
      const radius: number = diameter / 2;
      const second: number = (radius ** 2 * (1 - 1 / 9)) / (2 * Math.log(3));
      const fourth: number = ((radius * radius) ** 2 * (1 - 1 / 81)) / (4 * Math.log(3));
      const share: number = covered[field] / total;
      const agrees = (factor: number): boolean => {
        const perMm: number = (factor * density) / 100;
        const bare: number = Math.exp(-perMm * Math.PI * second);
        const deviation: number =
          bare * Math.sqrt((perMm * Math.PI ** 2 * fourth) / (total * 1e6));
        return Math.abs(share - (1 - bare)) < 4 * deviation;
      };
      assert.ok(
        agrees(1),
        `field ${field} covers ${share} of ${total} m2, expected ${1 - Math.exp(-(density / 100) * Math.PI * second)}`,
      );
      // The reading tells the authored density from its half and its double.
      assert.ok(!agrees(0.5) && !agrees(2), `field ${field} fits another density`);
    }
  }, 300_000);

  test("keeps relief on the face and the lips, and marks off the mouth", (): void => {
    const relief: Uint8Array = read(drawn, bodyMaterial(drawn).normalTexture);
    const uvs: Float64Array = layout(drawn);
    const { lining, vermilion }: ReturnType<typeof prepareHumanSkinRegions> = prepareHumanSkinRegions(skin);
    // The lips have furrows of their own, also where they turn into the mouth.
    const lips: Uint8Array = prepareHumanLipTexels(
      vermilion!, readPreparedMeshBuffers(skin.bodyMesh)?.positions ?? skin.bodyMesh.positions, corners, skin.coordinates,
    ).triangles;
    let faces: number = 0;
    let tilted: number = 0;
    for (let t: number = 0; t < areas.length; ++t) {
      const at: number = texel(uvs, t);
      const flat: boolean = Math.abs(relief[at]! - 127.5) < 1 && Math.abs(relief[at + 1]! - 127.5) < 1;
      if (facial(sites.face, t)) {
        ++faces;
        if (!flat) ++tilted;
      } else if (lips[t] === 0 && (wall[t] === 1 || [0, 1, 2].every((k: number): boolean => sites.face[corners[3 * t + k]!] === 0)))
        // A triangle that holds no centre has no texel, and the one under it is its neighbour's.
        for (const own of centres(uvs, t))
          assert.ok(
            Math.abs(relief[own]! - 127.5) < 1 && Math.abs(relief[own + 1]! - 127.5) < 1,
            `triangle ${t} carries relief off the face`,
          );
    }
    assert.ok(faces > 0 && tilted > 0, `${tilted} of ${faces} facial triangles carry relief`);
    for (const v of lining)
      assert.ok(sites.freckle[v] === 0 && sites.mole[v] === 0 && sites.acne[v] === 0);
  }, 300_000);

  test("paints a black pupil on the delivered globes without an image", (): void => {
    assert.equal(skin.eyeMeshes.length, 2);
    for (const { name, mesh } of skin.eyeMeshes) {
      const at: ArrayLike<number> = readPreparedMeshBuffers(mesh)?.positions ?? mesh.positions;
      const factors: Float32Array = paintHumanIris(at, HUMAN_IRIS_PALETTE.brown);
      let axis: number = 0;
      let nearest: number = Infinity;
      for (let v: number = 0; v < at.length; v += 3) {
        const away: number = Math.hypot(at[v + 1]!, at[v + 2]!);
        if (!(at[v]! > 0) || away >= nearest) continue;
        nearest = away;
        axis = v;
      }
      // UMA's own assertion on the pupil: every channel below 0.01.
      for (let c: number = 0; c < 3; ++c)
        assert.ok(factors[axis + c]! < 0.01, `${name} pupil channel ${c} is ${factors[axis + c]}`);
    }
  });

  /** Whether one field takes its full weight over a whole triangle. */
  /** Whether a triangle lies wholly on the skin of one field. The wall behind the lids is no skin. */
  function facial(weights: ArrayLike<number>, t: number): boolean {
    return wall[t] === 0 && [0, 1, 2].every((k: number): boolean => weights[corners[3 * t + k]!] === 1);
  }
});

function bodyOf(skin: IHumanTexturedSkin): IAutoMovieMesh {
  const geometry = skin.model.parts.find((part): boolean => part.id === "body")!.geometry;
  assert.ok(geometry.type === "mesh");
  return geometry.mesh;
}

function bodyMaterial(skin: IHumanTexturedSkin): IAutoMovieMaterial {
  return skin.model.materials.find((entry: IAutoMovieMaterial): boolean => entry.id === "human.skin")!;
}

/** Pixel coordinates of every triangle corner, six numbers per triangle. */
function layout(skin: IHumanTexturedSkin): Float64Array {
  const mesh: IAutoMovieMesh = bodyOf(skin);
  const buffers: ReturnType<typeof readPreparedMeshBuffers> = readPreparedMeshBuffers(mesh);
  const uvs: ArrayLike<number> = buffers?.uvs ?? mesh.uvs!;
  const indices: ArrayLike<number> = buffers?.indices ?? mesh.indices!;
  return Float64Array.from(
    { length: 2 * indices.length },
    (_: unknown, i: number): number => SIZE * uvs[2 * indices[i >> 1]! + (i & 1)]!,
  );
}

/** Byte offset of the pixel under one triangle's centroid. */
function texel(uvs: Float64Array, t: number): number {
  const x: number = Math.floor((uvs[6 * t]! + uvs[6 * t + 2]! + uvs[6 * t + 4]!) / 3);
  const y: number = Math.floor((uvs[6 * t + 1]! + uvs[6 * t + 3]! + uvs[6 * t + 5]!) / 3);
  return 3 * (y * SIZE + x);
}

/** Twice the signed area from an edge of a triangle, given as six numbers, to a point. */
function edge(p: Float64Array, i: number, j: number, x: number, y: number): number {
  return (p[2 * j]! - p[2 * i]!) * (y - p[2 * i + 1]!) - (p[2 * j + 1]! - p[2 * i + 1]!) * (x - p[2 * i]!);
}

/** Byte offsets of the pixels whose centres lie in one triangle. */
function centres(uvs: Float64Array, t: number): number[] {
  const p: Float64Array = uvs.subarray(6 * t, 6 * t + 6);
  const out: number[] = [];
  for (let y: number = Math.floor(Math.min(p[1]!, p[3]!, p[5]!)); y <= Math.max(p[1]!, p[3]!, p[5]!); ++y)
    for (let x: number = Math.floor(Math.min(p[0]!, p[2]!, p[4]!)); x <= Math.max(p[0]!, p[2]!, p[4]!); ++x)
      if ([0, 1, 2].every((k: number): boolean => edge(p, k, (k + 1) % 3, x + 0.5, y + 0.5) >= 0))
        out.push(3 * (y * SIZE + x));
  return out;
}

/**
 * Byte offsets of the pixels whose centres lie in one triangle, or the pixel
 * under the centroid of a triangle too small to hold a centre.
 */
function texels(uvs: Float64Array, t: number): number[] {
  const p: Float64Array = uvs.subarray(6 * t, 6 * t + 6);
  const out: number[] = centres(uvs, t);
  if (out.length > 0) return out;
  // A disc of radius `sqrt(1 / 2)` always holds a pixel centre, so a larger
  // inscribed circle, or a mirrored triangle, means the search above is wrong.
  const doubled: number = edge(p, 0, 1, p[4]!, p[5]!);
  const around: number = [0, 1, 2].reduce((sum: number, k: number): number => {
    const n: number = (k + 1) % 3;
    return sum + Math.hypot(p[2 * n]! - p[2 * k]!, p[2 * n + 1]! - p[2 * k + 1]!);
  }, 0);
  assert.ok(Math.abs(doubled) <= around * Math.SQRT1_2, `triangle ${t} holds a centre the search missed`);
  return [texel(uvs, t)];
}

/** IEC 61966-2-1 decoding of one byte. */
function decode(byte: number): number {
  const value: number = byte / 255;
  return value <= 0.04045 ? value / 12.92 : AutoMovieGeometryMath.pow((value + 0.055) / 1.055, 2.4);
}

/** Pixels of the RGB image one binding names. */
function read(skin: IHumanTexturedSkin, binding: IAutoMovieMaterial["normalTexture"]): Uint8Array {
  assert.ok(binding !== null && typeof binding === "object");
  const image: IAutoMovieImage = skin.model.images!.find(
    (entry: IAutoMovieImage): boolean => entry.id === binding.asset,
  )!;
  const bytes: Buffer = Buffer.from(image.data, "base64");
  const parts: Buffer[] = [];
  for (let at: number = 8; at < bytes.length; at += 12 + bytes.readUInt32BE(at))
    if (bytes.toString("latin1", at + 4, at + 8) === "IDAT")
      parts.push(bytes.subarray(at + 8, at + 8 + bytes.readUInt32BE(at)));
  const raw: Buffer = inflateSync(Buffer.concat(parts));
  const pixels: Uint8Array = new Uint8Array(3 * SIZE * SIZE);
  for (let y: number = 0; y < SIZE; ++y)
    pixels.set(raw.subarray(y * (3 * SIZE + 1) + 1, (y + 1) * (3 * SIZE + 1)), 3 * SIZE * y);
  return pixels;
}
