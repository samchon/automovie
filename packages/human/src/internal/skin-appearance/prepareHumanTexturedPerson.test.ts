import { AutoMovieGeometryModelValidationOperations as Validation } from "@automovie/geometry";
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

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { prepareHumanMasterSkin } from "../test/skin-rig/prepareHumanMasterSkin";
import { useHumanTestSharedStore } from "../test/skin-rig/useHumanTestSharedStore";
import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import { locateHumanFaceLandmarks } from "../skin-relief/locateHumanFaceLandmarks";
import type { IHumanSkinSites } from "./IHumanSkinSites";
import type { IHumanTexturedSkin } from "./IHumanTexturedSkin";
import { creaseHumanHands } from "./creaseHumanHands";
import { findHumanConjunctiva } from "./findHumanConjunctiva";
import { locateHumanFingerJoints } from "./locateHumanFingerJoints";
import { paintHumanIris } from "./paintHumanIris";
import { prepareHumanLipTexels } from "./prepareHumanLipTexels";
import { prepareHumanSkinRegions } from "./prepareHumanSkinRegions";
import { prepareHumanTexturedSkin } from "./prepareHumanTexturedSkin";
import { resolveHumanEye } from "./resolveHumanEye";
import { weighHumanSkinSites } from "./weighHumanSkinSites";

const SIZE: number = 4096;

/** Pixels per metre of UMA's 0.16 mm facial texel. */
const FINE: number = 1 / 0.00016;

const AUTHOR: Pick<IAutoMovieHumanParameters, "appearance" | "pigmentation"> = {
  pigmentation: { melanin: 0.1, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "green" },
  appearance: {
    skin: {
      oiliness: 0.4, wrinkles: 0.5, seed: 3,
      marks: { freckle: { amount: 0.3 }, blemish: { amount: 0.5 } },
    },
  } as IAutoMovieHumanParameters["appearance"],
};

useHumanTestSharedStore();

/** The delivered master of one generated person, dressed in its own skin. */
describe.each([
  ["averageWoman", HUMAN_TEST_PEOPLE.averageWoman],
  ["averageMan", HUMAN_TEST_PEOPLE.averageMan],
  ["unequalWoman", HUMAN_TEST_PEOPLE.unequalWoman],
] as const)("%s", (_name, person) => {
  let skin: IAutoMovieHumanPreparedSkin;
  let drawn: IHumanTexturedSkin;
  let regions: ReturnType<typeof prepareHumanSkinRegions>;
  let sites: IHumanSkinSites;
  let corners: ArrayLike<number>;
  let areas: Float64Array;
  let wall: Uint8Array;

  beforeAll((): void => {
    skin = prepareHumanMasterSkin(person);
    corners = skin.bodyMesh.indices!;
    const at: ArrayLike<number> = skin.bodyMesh.positions;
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
    regions = prepareHumanSkinRegions(skin);
    sites = weighHumanSkinSites(skin, regions, face);
  }, 900_000);

  // Its reported duration is the cost of one commissioned skin.
  test("bakes one commissioned skin", (): void => {
    drawn = prepareHumanTexturedSkin(skin, AUTHOR, SIZE);
    assert.deepEqual(
      drawn.model.images!.map((image: IAutoMovieImage): string => image.id.split(".")[1]!).sort(),
      ["film", "grain", "iris", "iris", "marks", "nail", "oil", "relief"],
    );
  }, 600_000);

  test("delivers a valid model on the same surface", (): void => {
    const report: ReturnType<typeof Validation.validateModel> =
      Validation.validateModel({ model: drawn.model });
    assert.ok(report.success, JSON.stringify(report).slice(0, 2000));
    const split: IAutoMovieMesh = bodyOf(drawn);
    const indices: ArrayLike<number> = split.indices!;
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

  test("keeps relief on the face, lips and hand creases, and marks off the mouth", (): void => {
    const relief: Uint8Array = read(drawn, bodyMaterial(drawn).normalTexture);
    const uvs: Float64Array = layout(drawn);
    const { lining, vermilion } = regions;
    const positions: ArrayLike<number> = skin.bodyMesh.positions;
    const normals: ArrayLike<number> = skin.bodyMesh.normals!;
    // The lips have furrows of their own, also where they turn into the mouth.
    const lips: Uint8Array = prepareHumanLipTexels(
      vermilion!, positions, corners, skin.coordinates,
    ).triangles;
    // The hands carry finger-joint and palm creases baked alongside facial relief.
    const creases: ReturnType<typeof creaseHumanHands> = creaseHumanHands(skin.restBones, locateHumanFingerJoints(skin.restBones));
    const folding: Uint8Array = new Uint8Array(positions.length / 3);
    for (let v: number = 0; v < folding.length; ++v) {
      const o: number = 3 * v;
      folding[v] = Number(creases.near(
        { x: positions[o]!, y: positions[o + 1]!, z: positions[o + 2]! },
        { x: normals[o]!, y: normals[o + 1]!, z: normals[o + 2]! },
      ));
    }
    const creased = (t: number): boolean =>
      (folding[corners[3 * t]!]! | folding[corners[3 * t + 1]!]! | folding[corners[3 * t + 2]!]!) === 1;
    let faces: number = 0;
    let tilted: number = 0;
    let hands: number = 0;
    let handTilted: number = 0;
    for (let t: number = 0; t < areas.length; ++t) {
      const at: number = texel(uvs, t);
      const flat: boolean = Math.abs(relief[at]! - 127.5) < 1 && Math.abs(relief[at + 1]! - 127.5) < 1;
      if (facial(sites.face, t)) {
        ++faces;
        if (!flat) ++tilted;
      } else if (creased(t)) {
        ++hands;
        if (!flat) ++handTilted;
      } else if (lips[t] === 0 && (wall[t] === 1 || [0, 1, 2].every((k: number): boolean => sites.face[corners[3 * t + k]!] === 0)))
        // A triangle that holds no centre has no texel, and the one under it is its neighbour's.
        for (const own of centres(uvs, t))
          assert.ok(
            Math.abs(relief[own]! - 127.5) < 1 && Math.abs(relief[own + 1]! - 127.5) < 1,
            `triangle ${t} carries relief off the face`,
          );
    }
    assert.ok(faces > 0 && tilted > 0, `${tilted} of ${faces} facial triangles carry relief`);
    assert.ok(hands > 0 && handTilted > 0, `${handTilted} of ${hands} hand-crease triangles carry relief`);
    for (const v of lining)
      assert.ok(sites.bare[v] === 0);
  }, 300_000);

  test("paints a black pupil on the delivered globes without an image", (): void => {
    assert.equal(skin.eyeMeshes.length, 2);
    for (const { name, mesh } of skin.eyeMeshes) {
      const at: ArrayLike<number> = mesh.positions;
      const factors: Float32Array = paintHumanIris(at, resolveHumanEye({ iris: "brown" }, "right", 0));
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
  const uvs: ArrayLike<number> = mesh.uvs!;
  const indices: ArrayLike<number> = mesh.indices!;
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
