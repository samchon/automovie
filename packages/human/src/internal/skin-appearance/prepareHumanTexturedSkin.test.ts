import { HUMAN_GLOSS_ROUGHNESS } from "./HUMAN_GLOSS_ROUGHNESS";
import { HUMAN_SKIN_HOLLOW_GLOSS } from "./HUMAN_SKIN_HOLLOW_GLOSS";
import { HUMAN_FACE_GLOSS } from "./HUMAN_FACE_GLOSS";
import { HUMAN_SKIN_SURFACE } from "./HUMAN_SKIN_SURFACE";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath, AutoMovieGeometryModelValidationOperations } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanParameters,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinPaint,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { Buffer } from "node:buffer";
import assert from "node:assert/strict";
import { inflateSync } from "node:zlib";
import { test } from "vitest";

import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import { HUMAN_EYE_PATTERN } from "./HUMAN_EYE_PATTERN";
import type { IHumanHandCreases } from "./IHumanHandCreases";
import type { IHumanSkinPaint } from "./IHumanSkinPaint";
import type { IHumanSkinSites } from "./IHumanSkinSites";
import type { IHumanTexturedSkin } from "./IHumanTexturedSkin";
import { rasterizeHumanSkinTexels } from "../skin-charts/rasterizeHumanSkinTexels";
import { locateHumanFaceLandmarks } from "../skin-relief/locateHumanFaceLandmarks";
import { creaseHumanHands } from "./creaseHumanHands";
import { decodeHumanSrgb } from "./decodeHumanSrgb";
import { deriveHumanSeed } from "./deriveHumanSeed";
import { locateHumanFingerJoints } from "./locateHumanFingerJoints";
import { prepareHumanSkinAppearance } from "./prepareHumanSkinAppearance";
import { prepareHumanSkinRegions } from "./prepareHumanSkinRegions";
import { prepareHumanSkinTone } from "./prepareHumanSkinTone";
import { prepareHumanTexturedSkin } from "./prepareHumanTexturedSkin";
import { measureHumanConjunctiva } from "./measureHumanConjunctiva";
import { resolveHumanEye } from "./resolveHumanEye";
import { sampleHumanSclera } from "./sampleHumanSclera";
import { tintHumanSclera } from "./tintHumanSclera";
import { weighHumanFaceGloss } from "./weighHumanFaceGloss";
import { weighHumanSkinSites } from "./weighHumanSkinSites";

type ISkin = Parameters<typeof prepareHumanTexturedSkin>[0];
type IAuthor = Pick<IAutoMovieHumanParameters, "appearance" | "pigmentation">;

const SIZE: number = 512;
const PIGMENT: NonNullable<IAuthor["pigmentation"]> = {
  melanin: 0.1, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "blue",
};

/** A closed ellipsoid shell with outward normals. */
function shell(
  centre: readonly number[], radii: readonly number[], columns: number, rows: number,
): { positions: number[]; normals: number[]; indices: number[] } {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  function add(x: number, y: number, z: number): void {
    positions.push(centre[0]! + radii[0]! * x, centre[1]! + radii[1]! * y, centre[2]! + radii[2]! * z);
    const n: number[] = [x / radii[0]!, y / radii[1]!, z / radii[2]!];
    const length: number = AutoMovieGeometryMath.hypot(n[0]!, n[1]!, n[2]!);
    normals.push(...n.map((value: number): number => value / length));
  }
  add(0, -1, 0);
  for (let j: number = 1; j < rows; ++j)
    for (let i: number = 0; i < columns; ++i) {
      const polar: number = Math.PI * (j / rows - 0.5);
      const turn: number = (2 * Math.PI * i) / columns;
      add(AutoMovieGeometryMath.cos(polar) * AutoMovieGeometryMath.cos(turn), AutoMovieGeometryMath.sin(polar), AutoMovieGeometryMath.cos(polar) * AutoMovieGeometryMath.sin(turn));
    }
  add(0, 1, 0);
  const top: number = positions.length / 3 - 1;
  for (let i: number = 0; i < columns; ++i) {
    const next: number = (i + 1) % columns;
    indices.push(0, 1 + i, 1 + next);
    for (let j: number = 0; j < rows - 2; ++j) {
      const a: number = 1 + j * columns + i;
      const b: number = 1 + j * columns + next;
      indices.push(a, a + columns, b + columns, a, b + columns, b);
    }
    indices.push(top, top - columns + next, top - columns + i);
  }
  return { positions, normals, indices };
}

/** A head over a chest, with two globes looking forward, in metres. */
function fixture(typed: boolean, trunk: readonly number[] = [0.12, 0.25, 0.2]): ISkin {
  const head: ReturnType<typeof shell> = shell([0, 1.62, 0], [0.1, 0.13, 0.08], 32, 24);
  const chest: ReturnType<typeof shell> = shell([0, 1.2, 0], trunk, 24, 16);
  const first: number = head.positions.length / 3;
  const count: number = first + chest.positions.length / 3;
  const positions: number[] = [...head.positions, ...chest.positions];
  const normals: number[] = [...head.normals, ...chest.normals];
  const indices: number[] = [...head.indices, ...chest.indices.map((v: number): number => v + first)];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  const coordinates: Float64Array = new Float64Array(3 * count);
  for (let v: number = 0; v < count; ++v) {
    boneIndices.push(v < first ? 0 : 1, 0, 0, 0);
    weights.push(1, 0, 0, 0);
    coordinates[3 * v] = v < first ? 0 : 1;
    coordinates[3 * v + 1] = positions[3 * v + 1]!;
    coordinates[3 * v + 2] = AutoMovieGeometryMath.atan2(positions[3 * v + 2]!, positions[3 * v]!);
  }
  const moved: number[] = Array.from({ length: 200 }, (_: unknown, i: number): number => 2 * i);
  const bodyMesh: IAutoMovieMesh = {
    positions: typed ? Float32Array.from(positions) : positions,
    normals: typed ? Float32Array.from(normals) : normals,
    uvs: null, indices: typed ? Uint32Array.from(indices) : indices,
    skin: {
      joints: ["head", "upperChest"],
      boneIndices: typed ? Uint16Array.from(boneIndices) : boneIndices,
      weights: typed ? Float32Array.from(weights) : weights,
    },
    targets: [
      {
        name: "sparse", indices: typed ? Uint32Array.from(moved) : moved,
        positions: moved.flatMap((v: number): number[] => [v, 1, 2]), normals: null,
      },
      { name: "dense", positions: positions.map((value: number): number => 2 * value), normals: null },
    ],
    contact: {
      regions: [], carriers: [], pairs: [], clearance: 0,
      vertexRegions: Array.from({ length: count }, (_: unknown, v: number): number => (v % 3) - 1),
    },
  };
  const globe: ReturnType<typeof shell> = shell([0, 0, 0], [0.012, 0.012, 0.012], 16, 12);
  function eye(side: "left" | "right"): ISkin["eyeMeshes"][number] {
    return {
      bone: `${side}Eye`, name: side === "right" ? "eye.globe" : "eye.globe.mirror",
      mesh: {
        ...globe, uvs: null, skin: null, colors: new Array<number>(globe.positions.length).fill(0.5),
      },
    };
  }
  const eyeMeshes: ISkin["eyeMeshes"] = [eye("right"), eye("left")];
  function bone(name: "leftEye" | "rightEye", z: number): IAutoMovieResolvedBone {
    return {
      bone: name, worldPosition: { x: 0.08, y: 1.64, z },
      localRotation: { x: 0, y: 0, z: 0, w: 1 }, worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  }
  function material(id: string, r: number, g: number, b: number): IAutoMovieMaterial {
    return {
      id, name: id, baseColor: { r, g, b, a: 1, hex: null }, metallic: 0, roughness: 0.75,
      emissive: null, opacity: 1, baseColorTexture: null,
    };
  }
  const model: IAutoMovieModel = {
    id: "human.skin.fixture", name: null, origin: "generated", asset: null, body: null,
    materials: [material("human.skin", 0.85, 0.72, 0.64), material("human.eye", 0.94, 0.94, 0.95)],
    parts: [
      {
        id: "body", name: "body", material: "human.skin", attachedBone: null, transform: null,
        geometry: { type: "mesh", mesh: bodyMesh },
      },
      ...eyeMeshes.map((entry: ISkin["eyeMeshes"][number]): IAutoMovieModel["parts"][number] => ({
        id: entry.name, name: entry.name, material: "human.eye", attachedBone: entry.bone,
        transform: null, geometry: { type: "mesh", mesh: entry.mesh },
      })),
    ],
  };
  return {
    revision: "fixture", bodyMesh, eyeMeshes, model, coordinates,
    owners: ["head", "trunk"],
    stationSpans: Float64Array.of(0, 1, 0, 1),
    restBones: [bone("leftEye", -0.031), bone("rightEye", 0.031)],
    mouth: {
      stomion: 1565, width: 24, upper: 8, lower: 9, subnasale: 1585, menton: [60, 1520],
    } as IAutoMovieHumanPreparedSkin["mouth"],
  };
}

function mesh(skin: IHumanTexturedSkin, id: string = "body"): IAutoMovieMesh {
  const geometry = skin.model.parts.find((part): boolean => part.id === id)!.geometry;
  assert.ok(geometry.type === "mesh");
  return geometry.mesh;
}

function material(skin: IHumanTexturedSkin, id: string = "human.skin"): IAutoMovieMaterial {
  return skin.model.materials.find((entry: IAutoMovieMaterial): boolean => entry.id === id)!;
}

/** Pixels of the image one binding names. */
function read(skin: IHumanTexturedSkin, binding: IAutoMovieMaterial["normalTexture"]): Uint8Array {
  assert.ok(binding !== null && typeof binding === "object");
  const image: IAutoMovieImage = skin.model.images!.find(
    (entry: IAutoMovieImage): boolean => entry.id === binding.asset,
  )!;
  const bytes: Buffer = Buffer.from(image.data, "base64");
  const width: number = bytes.readUInt32BE(16);
  const height: number = bytes.readUInt32BE(20);
  const parts: Buffer[] = [];
  for (let at: number = 8; at < bytes.length; at += 12 + bytes.readUInt32BE(at))
    if (bytes.toString("latin1", at + 4, at + 8) === "IDAT")
      parts.push(bytes.subarray(at + 8, at + 8 + bytes.readUInt32BE(at)));
  const raw: Buffer = inflateSync(Buffer.concat(parts));
  // Colour type 4 is grey with alpha, and the others here are RGB.
  const stride: number = (bytes[25] === 4 ? 2 : 3) * width;
  const pixels: Uint8Array = new Uint8Array(stride * height);
  for (let y: number = 0; y < height; ++y)
    pixels.set(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), stride * y);
  return pixels;
}

/** Triangle under every texel of the skin's images, or -1. */
function owned(drawn: IHumanTexturedSkin, size: number): Int32Array {
  const { indices, uvs }: IAutoMovieMesh = mesh(drawn);
  return rasterizeHumanSkinTexels({ size, indices: Uint32Array.from(indices!), uvs: Float32Array.from(uvs!) });
}

/**
 * Roughness and relative oil strength that the region of every texel gives the
 * skin before its hollows and nails, between the corners of the texel's triangle.
 */
function regionalGloss(
  skin: ISkin,
  drawn: IHumanTexturedSkin,
  size: number,
): { readonly roughness: Float64Array; readonly strength: Float64Array } {
  const face: IHumanFaceLandmarks | null = locateHumanFaceLandmarks(skin);
  assert.ok(face !== null);
  const { positions, normals }: IAutoMovieMesh = skin.bodyMesh;
  const { indices, uvs }: IAutoMovieMesh = mesh(drawn);
  const perVertex: readonly { readonly rough: number; readonly ratio: number }[] = Array.from(
    drawn.sources,
    (v: number): { readonly rough: number; readonly ratio: number } => {
      const sample = weighHumanFaceGloss(
        face, positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!, normals![3 * v]!,
      );
      return {
        rough: Math.sqrt(sample.width),
        ratio: sample.strength / HUMAN_FACE_GLOSS.body.strength,
      };
    },
  );
  const triangles: Int32Array = owned(drawn, size);
  const roughness: Float64Array = new Float64Array(triangles.length).fill(-1);
  const strength: Float64Array = new Float64Array(triangles.length).fill(-1);
  for (let i: number = 0; i < triangles.length; ++i) {
    const t: number = triangles[i]!;
    if (t < 0) continue; // Outside the map, no gloss can be measured.
    const [a, b, c]: number[] = Array.from(indices!.slice(3 * t, 3 * t + 3));
    const [ux, uy]: number[] = [0, 1].map((k: number): number => uvs![2 * b! + k]! - uvs![2 * a! + k]!);
    const [vx, vy]: number[] = [0, 1].map((k: number): number => uvs![2 * c! + k]! - uvs![2 * a! + k]!);
    const x: number = (i % size + 0.5) / size - uvs![2 * a!]!;
    const y: number = (Math.floor(i / size) + 0.5) / size - uvs![2 * a! + 1]!;
    const area: number = ux! * vy! - uy! * vx!;
    const s: number = (x * vy! - y * vx!) / area;
    const r: number = (ux! * y - uy! * x) / area;
    const w0: number = 1 - s - r;
    roughness[i] = w0 * perVertex[a!]!.rough + s * perVertex[b!]!.rough + r * perVertex[c!]!.rough;
    strength[i] = w0 * perVertex[a!]!.ratio + s * perVertex[b!]!.ratio + r * perVertex[c!]!.ratio;
  }
  return { roughness, strength };
}

function regional(skin: ISkin, drawn: IHumanTexturedSkin, size: number): Float64Array {
  return regionalGloss(skin, drawn, size).roughness;
}

function finish(
  edit: Partial<NonNullable<NonNullable<IAuthor["appearance"]>["skin"]>> = {},
): IAuthor {
  return { pigmentation: PIGMENT, appearance: { skin: { oiliness: 0.4, wrinkles: 0.5, ...edit } } as IAuthor["appearance"] };
}

test("skin paint changes only the requested maps on the same weighted surface", (): void => {
  const skin = fixture(true);
  const coordinates = Float64Array.from(skin.coordinates);
  for (let i = 1; i < coordinates.length; i += 3)
    coordinates[i] = coordinates[i - 1] === 0
      ? 0.5 + (coordinates[i]! - 1.62) / 0.26
      : 0.5 + (coordinates[i]! - 1.2) / 0.5;
  const draw = (paint?: IAutoMovieHumanSkinPaint): IHumanTexturedSkin =>
    prepareHumanTexturedSkin({ ...skin, coordinates }, {
      appearance: { skin: { oiliness: 0.4, wrinkles: 0, pores: 0, paint } },
    }, SIZE);
  const base = { r: 0, g: 1, b: 0, a: 1, hex: null };
  const pattern: IAutoMovieHumanSkinPaint.IPattern = {
    at: { owner: "head", station: 0.5, phase: 0 }, widthMm: 32, heightMm: 18,
    color: { r: 1, g: 0, b: 0, a: 0.5, hex: null },
  };
  const plain = draw();
  const green = draw({ base });
  const raised = draw({ base, patterns: [{ ...pattern, reliefMm: 1 }] });
  const flat = draw({ base, patterns: [pattern] });
  assert.deepEqual(raised.findings, []);
  const neutral: Uint8Array = read(plain, material(plain).detailNormalTexture!);
  assert.equal(neutral.length, 3 * 1024 * 1024);
  assert.ok(neutral.every((byte: number, i: number): boolean => byte === (i % 3 === 2 ? 255 : 128)));
  assert.deepEqual(material(flat).baseColorTexture, material(raised).baseColorTexture);
  assert.notDeepEqual(material(flat).normalTexture, material(raised).normalTexture);
  assert.deepEqual(material(flat).normalTexture, material(plain).normalTexture);
  const image = (drawn: IHumanTexturedSkin): Uint8Array => read(drawn, material(drawn).baseColorTexture);
  const pixels = image(flat);
  const before = image(green);
  const owners = owned(flat, SIZE);
  let centre = 0;
  let other = 0;
  for (let i = 0; i < owners.length; ++i) {
    const t = owners[i]!;
    if (t < 0) continue;
    const offset = 3 * i;
    assert.ok(before[offset] === 0 && before[offset + 1] === 255 && before[offset + 2] === 0);
    const from = skin.bodyMesh.indices![3 * t]!;
    if (coordinates[3 * from] === 1) {
      ++other;
      assert.ok(pixels[offset] === 0 && pixels[offset + 1] === 255 && pixels[offset + 2] === 0);
    }
    // IEC 61966-2-1 encodes the half-red, half-green centre as 188 in both channels.
    if (pixels[offset] === 188 && pixels[offset + 1] === 188 && pixels[offset + 2] === 0) ++centre;
  }
  assert.ok(centre > 0 && other > 0);
  assert.deepEqual(image(raised), pixels);
  for (const drawn of [green, flat, raised]) {
    assert.deepEqual(drawn.findings, plain.findings);
    assert.deepEqual(material(drawn).detailNormalTexture, material(plain).detailNormalTexture);
    assert.deepEqual(read(drawn, material(drawn).detailNormalTexture!), neutral);
    assert.deepEqual(drawn.sources, plain.sources);
    const { colors: painted, ...after } = mesh(drawn);
    const { colors: original, ...before } = mesh(plain);
    assert.ok(painted && original);
    assert.deepEqual(after, before);
    assert.deepEqual(mesh(drawn, "eye.globe"), mesh(plain, "eye.globe"));
    assert.deepEqual(mesh(drawn, "eye.globe.mirror"), mesh(plain, "eye.globe.mirror"));
  }
});

test("pigment alone recolours skin and irises without splitting the body", (): void => {
  for (const typed of [false, true]) {
    const skin: ISkin = fixture(typed);
    const drawn: IHumanTexturedSkin = prepareHumanTexturedSkin(skin, { pigmentation: PIGMENT }, SIZE);
    assert.equal(drawn.sources.length, skin.coordinates.length / 3);
    assert.ok(drawn.sources.every((from: number, v: number): boolean => from === v));
    assert.equal(material(drawn).normalTexture, undefined);
    assert.equal(material(drawn).baseColorTexture, null);
    assert.equal(material(drawn).roughness, 0.75);
    const paint: IHumanSkinPaint = prepareHumanSkinAppearance(skin)(PIGMENT)!;
    const base: IAutoMovieMaterial["baseColor"] = material(drawn).baseColor;
    const colors: ArrayLike<number> = mesh(drawn).colors!;
    assert.equal(colors.length, skin.coordinates.length);
    // Every vertex shows the paint's colour, which varies over the skin.
    paint.vertices.forEach((vertex: number, row: number): void =>
      [base.r, base.g, base.b].forEach((value: number, c: number): void =>
        assert.ok(nclose(value * colors[3 * vertex + c]!, paint.base![c]! * paint.factors[3 * row + c]!, 1e-6))));
    // Only the globes bind images, an iris each and one film, and the iris replaces their own colours.
    assert.equal(material(drawn).metallicRoughnessTexture, undefined);
    assert.equal(drawn.model.images!.length, 3);
    const pixels: Uint8Array = read(drawn, material(drawn, "human.eye").baseColorTexture);
    const centre: number = 3 * (512 * 1024 + 512);
    assert.ok(pixels[centre]! < 10 && pixels[centre + 2]! < 10);
    const stroma: number = centre + 3 * 150;
    assert.ok(pixels[stroma + 2]! > 1.3 * pixels[stroma]!, "a blue iris");
    assert.deepEqual([...pixels.subarray(0, 3)], [248, 248, 249]);
    for (const name of ["eye.globe", "eye.globe.mirror"]) {
      assert.equal(mesh(drawn, name).colors, undefined);
      assert.equal(mesh(drawn, name).uvs!.length, (2 * mesh(drawn, name).positions.length) / 3);
    }
  }
});

test("one blue and one brown eye are data of two sides", (): void => {
  const drawn: IHumanTexturedSkin = prepareHumanTexturedSkin(
    fixture(false), { pigmentation: { ...PIGMENT, eyes: { left: { iris: { outer: "#4a2611", inner: "#4a2611" } } } } }, SIZE,
  );
  const eyes: string[] = ["eye.globe", "eye.globe.mirror"].map((id: string): string =>
    drawn.model.parts.find((part): boolean => part.id === id)!.material!);
  assert.deepEqual(eyes, ["human.eye", "human.eye.left"]);
  const [right, left]: number[] = eyes.map((id: string): number => {
    const pixels: Uint8Array = read(drawn, material(drawn, id).baseColorTexture);
    const stroma: number = 3 * (512 * 1024 + 512 + 150);
    return pixels[stroma + 2]! / pixels[stroma]!;
  });
  assert.ok(right! > 1.3 && left! < 0.8, `${right} ${left}`);
});

test("no two eyes share a pattern unless their seeds are stated alike", (): void => {
  const irises = (revision: string, eyes?: NonNullable<IAuthor["pigmentation"]>["eyes"]): string[] =>
    prepareHumanTexturedSkin({ ...fixture(false), revision }, { pigmentation: { ...PIGMENT, ...(eyes && { eyes }) } }, SIZE)
      .model.images!.filter(({ id }: IAutoMovieImage): boolean => id.startsWith("human.iris."))
      .map(({ data }: IAutoMovieImage): string => data);
  assert.equal(new Set([...irises("one"), ...irises("another")]).size, 4);
  const alike: IHumanTexturedSkin = prepareHumanTexturedSkin(
    fixture(false), { pigmentation: { ...PIGMENT, eyes: { left: { seed: 4 }, right: { seed: 4 } } } }, SIZE,
  );
  assert.equal(alike.model.images!.length, 2);
});

test("the film over the cornea shines as far as the limbus and the white is duller", (): void => {
  const drawn: IHumanTexturedSkin = prepareHumanTexturedSkin(fixture(true), { pigmentation: PIGMENT }, SIZE);
  const eye: IAutoMovieMaterial = material(drawn, "human.eye");
  const gloss: Uint8Array = read(drawn, eye.metallicRoughnessTexture);
  const row: number[] = Array.from({ length: 256 }, (_: unknown, x: number): number =>
    eye.roughness * gloss[3 * (256 * 512 + 256 + x) + 1]! / 255);
  // The iris image shows a radius of 5.85 mm on a 12 mm globe whose equator
  // lies 0.45 of the 512 pixels from the centre.
  const limbus: number = 0.45 * 512 * 5.85 / 12;
  row.forEach((roughness: number, x: number): void => {
    if (x > 0) assert.ok(roughness >= row[x - 1]!);
    if (x + 1 < limbus) assert.equal(roughness, row[0]);
  });
  assert.ok(row[0]! < 0.1, "a wet cornea mirrors its surroundings");
  assert.ok(row[255]! > 3 * row[0]!);
  assert.equal(eye.metallic, 0);
});

test("a change to the pore seed identifies both changed gloss images on the same skin", (): void => {
  const skin: ISkin = { ...fixture(true, [0.02, 0.04, 0.03]), owners: ["head", "finger.left.index.nail"] };
  const draw = (seed: number): IHumanTexturedSkin => prepareHumanTexturedSkin(skin, finish({ oiliness: 0.4, seed }), SIZE);
  const one: IHumanTexturedSkin = draw(3);
  const two: IHumanTexturedSkin = draw(9);
  for (const channel of ["metallicRoughnessTexture", "specularIntensityTexture"] as const) {
    const first = material(one)[channel];
    const next = material(two)[channel];
    assert.notDeepEqual(read(one, first), read(two, next));
    assert.notDeepEqual(first, next);
  }
});

test("nails shine more than the skin, whatever the skin around them", (): void => {
  // Nails take the texel of the face, so the shell in their place is small.
  const skin: ISkin = fixture(true, [0.02, 0.04, 0.03]);

  // Compare face gloss with and without a distant nail, with and without oil,
  // reading reconstructed roughness and specular intensity independently of asset names.
  for (const oiliness of [0, 0.4]) {
    const withNail: IHumanTexturedSkin = prepareHumanTexturedSkin(
      { ...skin, owners: ["head", "finger.left.index.nail"] }, finish({ oiliness }), SIZE,
    );
    const withoutNail: IHumanTexturedSkin = prepareHumanTexturedSkin(
      skin, finish({ oiliness }), SIZE,
    );
    const sampleFace = (
      drawn: IHumanTexturedSkin,
      hasNail: boolean,
    ): { readonly rough: Map<number, number>; readonly shine: Map<number, number>; readonly own: ReturnType<typeof regionalGloss> } => {
      const mat: IAutoMovieMaterial = material(drawn);
      const gloss: Uint8Array = read(drawn, mat.metallicRoughnessTexture);
      const strength: Uint8Array = read(drawn, mat.specularIntensityTexture);
      const uvs: ArrayLike<number> = mesh(drawn).uvs!;
      const own: ReturnType<typeof regionalGloss> = regionalGloss(skin, drawn, SIZE);
      const rough: Map<number, number> = new Map();
      const shine: Map<number, number> = new Map();
      drawn.sources.forEach((from: number, v: number): void => {
        const x: number = Math.min(SIZE - 1, Math.floor(uvs[2 * v]! * SIZE));
        const y: number = Math.min(SIZE - 1, Math.floor(uvs[2 * v + 1]! * SIZE));
        const texel: number = SIZE * y + x;
        const r: number = mat.roughness * gloss[3 * texel + 1]! / 255;
        const s: number = mat.specularIntensity! * strength[2 * texel + 1]! / 255;
        if (hasNail && skin.coordinates[3 * from] === 1) {
          assert.ok(nclose(r, HUMAN_GLOSS_ROUGHNESS.nail, 0.003));
          assert.equal(s, 1);
          return;
        }
        if (skin.coordinates[3 * from] !== 0) return;
        assert.ok(Math.abs(r - own.roughness[texel]!) < HUMAN_SKIN_HOLLOW_GLOSS.roughness + 0.003, "skin keeps its own");
        if (oiliness === 0) assert.equal(s, 0, "skin without oil reflects nothing");
        else {
          const expectedOil: number = Math.min(1, oiliness * own.strength[texel]!);
          assert.ok(
            Math.abs(s - expectedOil) < oiliness * HUMAN_SKIN_HOLLOW_GLOSS.oil + 0.005,
            `oil ${s} vs ${expectedOil}`,
          );
        }
        if (!rough.has(from)) {
          rough.set(from, r);
          shine.set(from, s);
        }
      });
      return { rough, shine, own };
    };
    const nailedFace = sampleFace(withNail, true);
    const bareFace = sampleFace(withoutNail, false);
    assert.ok(nailedFace.rough.size > 100);
    assert.equal(bareFace.rough.size, nailedFace.rough.size);
    for (const [v, r] of nailedFace.rough) {
      // Chart packing shifts texel centres slightly when a nail is present, so a ridge or hollow
      // can land on either side; both stay within the symmetric hollow-roughness and hollow-oil bands.
      assert.ok(Math.abs(bareFace.rough.get(v)! - r) <= 2 * HUMAN_SKIN_HOLLOW_GLOSS.roughness + 0.008);
      assert.ok(Math.abs(bareFace.shine.get(v)! - nailedFace.shine.get(v)!) <= 2 * oiliness * HUMAN_SKIN_HOLLOW_GLOSS.oil + 0.02);
    }

    if (oiliness > 0) {
      // A hollow of the face is rougher than the skin over it by its depth, with or without a nail.
      for (const [drawn, hasNail, own] of [
        [withNail, true, nailedFace.own],
        [withoutNail, false, bareFace.own],
      ] as const) {
        const rough: Uint8Array = read(drawn, material(drawn).metallicRoughnessTexture);
        const shade: Uint8Array = read(drawn, material(drawn).baseColorTexture);
        const smooth: Float64Array = own.roughness;
        const met: number[] = [];
        for (let i: number = 0; i < shade.length / 3; ++i) {
          // The bed of a nail is darker than its edge too, and as smooth as the edge.
          if (shade[3 * i + 2]! === 255 || (hasNail && Math.abs(rough[3 * i + 1]! - 255 * HUMAN_GLOSS_ROUGHNESS.nail) < 1)) continue;
          met.push(255 * smooth[i]!);
          // The shade of blue light gives the depth that the gloss must follow, within its
          // rounding: half a byte of the shade is 1.06 of the gloss, whose two are rounded too.
          const depth: number = -2.4 * AutoMovieGeometryMath.log((shade[3 * i + 2]! / 255 + 0.055) / 1.055) / (0.3 * 0.45);
          assert.ok(Math.abs(rough[3 * i + 1]! - 255 * smooth[i]! - 255 * HUMAN_SKIN_HOLLOW_GLOSS.roughness * depth) < 2.1);
        }
        assert.ok(met.length > 20, `${met.length} hollows`);
        // The nose is 17 bytes smoother than the upper lip, so the hollows tell the regions apart.
        const spread: number = met.reduce((a: number, b: number): number => Math.max(a, b)) - met.reduce((a: number, b: number): number => Math.min(a, b));
        assert.ok(spread > 10, `${spread} bytes between the regions`);
      }
    }
  }

  // A separate fixture with no contributing gloss region or requested texture draws no gloss image,
  // builds no UV atlas and performs no unnecessary pixel or eye work.
  for (const [columns, rows] of [[12, 8], [24, 16]] as const) {
    const trunk = shell([0, 1.2, 0], [0.12, 0.25, 0.2], columns, rows);
    const count: number = trunk.positions.length / 3;
    const coordinates: Float64Array = new Float64Array(3 * count);
    for (let v: number = 0; v < count; ++v) {
      coordinates[3 * v] = 0;
      coordinates[3 * v + 1] = trunk.positions[3 * v + 1]!;
      coordinates[3 * v + 2] = AutoMovieGeometryMath.atan2(trunk.positions[3 * v + 2]!, trunk.positions[3 * v]!);
    }
    const trunkSkin = (owners: readonly string[], onIndexRead?: () => void): ISkin => {
      const rawIndices: Uint32Array = Uint32Array.from(trunk.indices);
      const indices: Uint32Array = onIndexRead === undefined
        ? rawIndices
        : new Proxy(rawIndices, {
            get(target, prop) {
              if (typeof prop === "string" && /^\d+$/u.test(prop)) onIndexRead();
              const value: unknown = Reflect.get(target, prop, target);
              return typeof value === "function" ? value.bind(target) : value;
            },
          });
      const bodyMesh: IAutoMovieMesh = {
        positions: Float32Array.from(trunk.positions),
        normals: Float32Array.from(trunk.normals),
        uvs: null,
        indices,
        skin: {
          joints: ["upperChest"],
          boneIndices: Uint16Array.from(Array.from({ length: count }, () => [0, 0, 0, 0]).flat()),
          weights: Float32Array.from(Array.from({ length: count }, () => [1, 0, 0, 0]).flat()),
        },
      };
      const baseMat: IAutoMovieMaterial = {
        id: "human.skin", name: "human.skin", baseColor: { r: 0.85, g: 0.72, b: 0.64, a: 1, hex: null },
        metallic: 0, roughness: 0.75, emissive: null, opacity: 1, baseColorTexture: null,
      };
      return {
        revision: `trunk.${columns}x${rows}`,
        bodyMesh,
        eyeMeshes: [],
        model: {
          id: "human.trunk.fixture", name: null, origin: "generated", asset: null, body: null,
          materials: [baseMat],
          parts: [{
            id: "body", name: "body", material: "human.skin", attachedBone: null, transform: null,
            geometry: { type: "mesh", mesh: bodyMesh },
          }],
        },
        coordinates,
        owners: [...owners],
        stationSpans: Float64Array.of(0, 1),
        restBones: [],
        mouth: skin.mouth,
      };
    };
    let headReads: number = 0;
    let bareReads: number = 0;
    const head = { get face(): undefined { ++headReads; return undefined; } };
    const bare: IHumanTexturedSkin = prepareHumanTexturedSkin(
      trunkSkin(["trunk"], () => { ++bareReads; }),
      { ...finish(), head },
      SIZE,
    );
    assert.equal(headReads, 0, "no eye preparation without eyes, lids or eye pockets");
    assert.equal(material(bare).metallicRoughnessTexture, undefined);
    assert.equal(material(bare).specularIntensityTexture, undefined);
    assert.equal(material(bare).normalTexture, undefined);
    assert.equal(material(bare).detailNormalTexture, undefined);
    assert.equal(material(bare).baseColorTexture, null);
    assert.deepEqual(bare.model.images, []);
    assert.equal(mesh(bare).uvs, null);
    assert.equal(bare.sources.length, count);
    assert.equal(bareReads, 0, "no index scans or atlas work when no texture region contributes");

    // Restoring a nail owner on the same surface activates gloss and atlas baking.
    let nailedReads: number = 0;
    const nailed: IHumanTexturedSkin = prepareHumanTexturedSkin(
      trunkSkin(["finger.left.index.nail"], () => { ++nailedReads; }),
      finish({ oiliness: 0 }),
      SIZE,
    );
    assert.ok(material(nailed).metallicRoughnessTexture !== undefined);
    assert.ok(material(nailed).specularIntensityTexture !== undefined);
    assert.ok(mesh(nailed).uvs !== null);
    assert.ok(nailedReads > 0);
    const nailGloss: Uint8Array = read(nailed, material(nailed).metallicRoughnessTexture);
    const nailStrength: Uint8Array = read(nailed, material(nailed).specularIntensityTexture);
    const nailUvs: ArrayLike<number> = mesh(nailed).uvs!;
    for (let v: number = 0; v < nailed.sources.length; ++v) {
      const x: number = Math.min(SIZE - 1, Math.floor(nailUvs[2 * v]! * SIZE));
      const y: number = Math.min(SIZE - 1, Math.floor(nailUvs[2 * v + 1]! * SIZE));
      assert.ok(nclose(material(nailed).roughness * nailGloss[3 * (SIZE * y + x) + 1]! / 255, HUMAN_GLOSS_ROUGHNESS.nail, 0.003));
      assert.equal(material(nailed).specularIntensity! * nailStrength[2 * (SIZE * y + x) + 1]! / 255, 1);
    }

    // Undoing back to bare trunk restores the exact texture-free result.
    const undone: IHumanTexturedSkin = prepareHumanTexturedSkin(trunkSkin(["trunk"]), finish(), SIZE);
    assert.deepEqual(undone.findings, bare.findings);
    assert.deepEqual(undone.sources, bare.sources);
    assert.deepEqual(material(undone), material(bare));
    assert.deepEqual(undone.model.images, bare.model.images);
    assert.deepEqual(mesh(undone).colors, mesh(bare).colors);
    assert.equal(mesh(undone).uvs, null);
  }
});

test("a split skin keeps every prepared attribute and the surface itself", (): void => {
  for (const typed of [false, true]) {
    const skin: ISkin = fixture(typed);
    const before: string = JSON.stringify(fixture(typed).bodyMesh);
    const drawn: IHumanTexturedSkin = prepareHumanTexturedSkin(skin, finish(), SIZE);
    const split: IAutoMovieMesh = mesh(drawn);
    const count: number = skin.coordinates.length / 3;
    assert.ok(drawn.sources.length > count);
    assert.equal(split.positions instanceof Float32Array, typed);
    const source: ArrayLike<number> = skin.bodyMesh.positions;
    const corners: ArrayLike<number> = skin.bodyMesh.indices!;
    assert.equal(split.indices!.length, corners.length);
    split.indices!.forEach((v: number, i: number): void => assert.equal(drawn.sources[v], corners[i]));
    const sparse: NonNullable<IAutoMovieMesh["targets"]>[number] = split.targets![0]!;
    const rows: Map<number, number> = new Map();
    sparse.indices!.forEach((v: number, i: number): void => {
      assert.ok(i === 0 || v > sparse.indices![i - 1]!);
      rows.set(v, i);
    });
    drawn.sources.forEach((from: number, v: number): void => {
      if (v < count) assert.equal(from, v);
      for (let c: number = 0; c < 3; ++c) {
        assert.equal(split.positions[3 * v + c], source[3 * from + c]);
        assert.equal(split.targets![1]!.positions[3 * v + c], skin.bodyMesh.targets![1]!.positions[3 * from + c]);
      }
      assert.equal(split.skin!.boneIndices[4 * v], skin.bodyMesh.skin!.boneIndices[4 * from]);
      assert.equal(split.contact!.vertexRegions[v], (from % 3) - 1);
      const row: number | undefined = rows.get(v);
      assert.equal(row !== undefined, from < 400 && from % 2 === 0);
      if (row !== undefined) assert.equal(sparse.positions[3 * row], from);
    });
    assert.ok(Array.from(split.uvs!).every((value: number): boolean => value >= 0 && value <= 1));
    assert.ok(Array.from(split.colors!).every((value: number): boolean => value >= 0 && value <= 1));
    assert.equal(JSON.stringify(skin.bodyMesh), before);
  }
});

test("a lighter vermilion survives the image while the surrounding skin keeps its colour", (): void => {
  const source = fixture(false);
  // Two small patches at the seam of the lips and well below the mouth.
  const bodyMesh: IAutoMovieMesh = {
    positions: [0.09, 1.565, 0, 0.09, 1.567, 0, 0.09, 1.565, 0.002,
      0.09, 1.53, 0, 0.09, 1.532, 0, 0.09, 1.53, 0.002],
    normals: [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0],
    indices: [0, 1, 2, 3, 4, 5], uvs: null, skin: null,
  };
  const skin: ISkin = {
    ...source, bodyMesh, eyeMeshes: [], restBones: [], owners: ["lips", "head"],
    coordinates: Float64Array.of(0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1),
    model: { ...source.model, parts: [{ ...source.model.parts[0]!, geometry: { type: "mesh", mesh: bodyMesh } }] },
    mouth: {
      ...source.mouth,
      vermilion: {
        upper: [[90, 1565, -24], [90, 1573, 0], [90, 1565, 24]],
        lower: [[90, 1565, -24], [90, 1556, 0], [90, 1565, 24]],
      },
    },
  };
  for (const melanin of [0.2, 0.5]) {
    const pigmentation = { ...PIGMENT, melanin };
    const expected = prepareHumanSkinTone(pigmentation.eumelaninShare)(pigmentation);
    const drawn = prepareHumanTexturedSkin(skin, {
      pigmentation, appearance: { skin: { oiliness: 0.4, wrinkles: 0, pores: 0 } },
    }, 64);
    const { baseColor, baseColorTexture } = material(drawn);
    const pixels = read(drawn, baseColorTexture);
    const triangles = owned(drawn, 64);
    const { colors, indices } = mesh(drawn);
    for (const t of [0, 1]) {
      const vertex = indices![3 * t]!;
      const at = triangles.indexOf(t);
      assert.ok(at >= 0);
      const target = t === 0 ? expected.regions.lip!.rgb : expected.skin.rgb;
      for (const [c, base] of [baseColor.r, baseColor.g, baseColor.b].entries()) {
        const factor = base * colors![3 * vertex + c]!;
        if (t === 1) {
          assert.equal(pixels[3 * at + c], 255);
          assert.ok(nclose(factor, target[c]!, 1e-6));
        } else if (target[c]! > expected.skin.rgb[c]!) {
          // Furrows vary locally. The channel must reach beyond the skin under it.
          let peak: number = 0;
          for (let i: number = 0; i < triangles.length; ++i)
            if (triangles[i] === t) peak = Math.max(peak, pixels[3 * i + c]!);
          assert.ok(factor * decodeHumanSrgb(peak / 255) >= target[c]! * 0.99, `${melanin} channel ${c}`);
        }
      }
    }
  }
});

test("the lips take texels as fine as the face around them", (): void => {
  const skin: ISkin = fixture(true);
  const positions: ArrayLike<number> = skin.bodyMesh.positions;
  const line = (height: number): AutoMovieVector3Tuple[] =>
    Array.from({ length: 21 }, (_: unknown, i: number): AutoMovieVector3Tuple => {
      const z: number = 4 * (i - 10);
      return [90, 1565 + height * Math.sqrt(1 - ((z / 40) * (z / 40))), z];
    });
  const inside = (v: number): boolean => positions[3 * v]! > 0.05 &&
    (((1000 * positions[3 * v + 1]! - 1565) / 36) * ((1000 * positions[3 * v + 1]! - 1565) / 36)) + ((1000 * positions[3 * v + 2]! / 40) * (1000 * positions[3 * v + 2]! / 40)) < 1;
  const coordinates: Float64Array = Float64Array.from(skin.coordinates);
  for (let v: number = 0; v < coordinates.length / 3; ++v) if (inside(v)) coordinates[3 * v] = 2;
  const drawn: IHumanTexturedSkin = prepareHumanTexturedSkin({
    ...skin, coordinates, owners: ["head", "trunk", "lips"],
    mouth: { ...skin.mouth, vermilion: { upper: line(36), lower: line(-36) } },
  }, finish(), SIZE);
  const { positions: places, indices, uvs }: IAutoMovieMesh = mesh(drawn);
  /** Pixels per metre along the longest edge of a triangle. */
  const density = (corners: readonly number[]): number => Math.max(...corners.map((a: number, k: number): number => {
    const b: number = corners[(k + 1) % 3]!;
    return SIZE * AutoMovieGeometryMath.hypot(uvs![2 * a]! - uvs![2 * b]!, uvs![2 * a + 1]! - uvs![2 * b + 1]!) /
      Math.sqrt([0, 1, 2].map((c: number): number => places[3 * a + c]! - places[3 * b + c]!).reduce((sum, value) => sum + value * value, 0));
  }));
  let lips: number = 0;
  for (let i: number = 0; i < indices!.length; i += 3) {
    const corners: number[] = Array.from(indices!.slice(i, i + 3));
    if (!corners.every((v: number): boolean => inside(drawn.sources[v]!))) continue;
    ++lips;
    // The face takes 0.16 mm at 4096 pixels. A slant within a chart shortens an edge.
    assert.ok(density(corners) > 0.8 * SIZE / (4096 * 0.00016), `${density(corners)}`);
  }
  assert.ok(lips > 4, `${lips} triangles of the lips`);
});

test("a whole finish is a valid model with the texel of the face, and relief on the face and in the creases of a hand alone", (): void => {
  // The flat shell is a right hand with its fingers along +Z, whose tips are nails.
  const plain: ISkin = fixture(true, [0.045, 0.012, 0.085]);
  const { positions, indices }: IAutoMovieMesh = plain.bodyMesh;
  // At half the size the image has half the edge.
  const half = ({ x, y, z }: IAutoMovieResolvedBone["worldPosition"]): IAutoMovieResolvedBone["worldPosition"] => ({ x: x / 2, y: y / 2, z: z / 2 });
  for (let i: number = 0; i < positions.length; ++i) positions[i] = positions[i]! / 2;
  const coordinates: Float64Array = Float64Array.from(plain.coordinates);
  for (let v: number = 0; v < coordinates.length / 3; ++v)
    if (coordinates[3 * v] === 1 && positions[3 * v + 2]! > 0.03) coordinates[3 * v] = 2;
  const hand: IAutoMovieResolvedBone[] = Object.entries({
    rightHand: [0, -75], rightIndexProximal: [-30, 5], rightIndexIntermediate: [-30, 45], rightIndexDistal: [-30, 70],
    rightLittleProximal: [30, 5], rightLittleIntermediate: [30, 35], rightLittleDistal: [30, 55],
  }).map(([bone, [x, z]]: [string, number[]]): IAutoMovieResolvedBone => ({
    ...plain.restBones[0]!, bone: bone as IAutoMovieResolvedBone["bone"], worldPosition: { x: x! / 1000, y: 1.2, z: z! / 1000 },
  }));
  const { stomion, width, upper, lower, subnasale, menton }: ISkin["mouth"] = plain.mouth;
  const still = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const skin: ISkin = {
    ...plain, coordinates, owners: ["head", "trunk", "finger.left.index.nail"],
    restBones: [...plain.restBones, ...hand].map((bone) => ({ ...bone, worldPosition: half(bone.worldPosition) })),
    mouth: {
      ...plain.mouth, stomion: stomion / 2, width: width / 2, upper: upper / 2, lower: lower / 2, subnasale: subnasale / 2,
      menton: [menton[0] / 2, menton[1] / 2],
    },
    model: {
      ...plain.model,
      rig: {
        root: still,
        rig: {
          type: "rig", id: "fixture",
          links: ["upperChest", "head", "rightEye", "leftEye"].map((id) => ({ id, mass: null, solids: [] })),
          joints: [["head", "upperChest"], ["rightEye", "head"], ["leftEye", "head"]].map(([id, parent]) =>
            ({ id: id!, parent: parent!, child: id!, frame: still, motion: { type: "axes", axes: [] } })),
        },
      },
    },
  };
  const drawn: IHumanTexturedSkin = prepareHumanTexturedSkin(
    skin, finish({ seed: 3, marks: { freckle: { amount: 0.3 }, blemish: { amount: 0.5 } } }),
  );
  assert.deepEqual(
    drawn.model.images!.map(({ id }: IAutoMovieImage): string => id.split(".")[1]!).sort(),
    ["film", "grain", "iris", "iris", "marks", "nail", "oil", "relief"],
  );
  const report: ReturnType<typeof AutoMovieGeometryModelValidationOperations.validateModel> = AutoMovieGeometryModelValidationOperations.validateModel({ model: drawn.model });
  assert.ok(report.success, JSON.stringify(report).slice(0, 2000));

  const relief: Uint8Array = read(drawn, material(drawn).normalTexture);
  const size: number = Math.sqrt(relief.length / 3);
  const { face }: IHumanSkinSites = weighHumanSkinSites(skin, prepareHumanSkinRegions(skin), locateHumanFaceLandmarks(skin));
  const creases: IHumanHandCreases = creaseHumanHands(skin.restBones, locateHumanFingerJoints(skin.restBones));
  const near = (v: number): boolean => {
    const [at, out]: { x: number; y: number; z: number }[] = [positions, plain.bodyMesh.normals!].map((from) =>
      ({ x: from[3 * v]!, y: from[3 * v + 1]!, z: from[3 * v + 2]! }));
    return creases.near(at!, out!);
  };
  const { uvs, indices: split }: IAutoMovieMesh = mesh(drawn);
  const kinds: ("face" | "crease" | "bare" | "border")[] = [];
  let finest: number = 0;
  for (let i: number = 0; i < indices!.length; i += 3) {
    const corners: number[] = Array.from(indices!.slice(i, i + 3));
    const facial: boolean = corners.every((v: number): boolean => face[v] === 1);
    kinds.push(facial ? "face" : corners.some((v: number): boolean => face[v]! > 0) ? "border" : corners.some(near) ? "crease" : "bare");
    const [a, b, c]: number[][] = corners.map((v: number): number[] => Array.from(positions.slice(3 * v, 3 * v + 3)));
    const [u, w]: number[][] = [b!, c!].map((to: number[]): number[] => to.map((value: number, k: number): number => value - a![k]!));
    // Pixels of the triangle at the texel of 0.16 mm, seen square on.
    const full: number = AutoMovieGeometryMath.hypot(
      u![1]! * w![2]! - u![2]! * w![1]!, u![2]! * w![0]! - u![0]! * w![2]!, u![0]! * w![1]! - u![1]! * w![0]!,
    ) / 2 / (0.00016 * 0.00016);
    const [p, q, r]: number[][] = Array.from(split!.slice(i, i + 3), (v: number): number[] => [size * uvs![2 * v]!, size * uvs![2 * v + 1]!]);
    const pixels: number = ((q![0]! - p![0]!) * (r![1]! - p![1]!) - (r![0]! - p![0]!) * (q![1]! - p![1]!)) / 2;
    // Single-precision coordinates move each corner by under a thousandth of a pixel.
    const slack: number = 0.002 * (AutoMovieGeometryMath.hypot(q![0]! - p![0]!, q![1]! - p![1]!) + AutoMovieGeometryMath.hypot(r![0]! - p![0]!, r![1]! - p![1]!) + 0.01);
    assert.ok(pixels > -slack, `triangle ${i / 3} is folded`);
    assert.ok(pixels <= full + slack, `triangle ${i / 3} is finer than the face`);
    if (!facial) continue;
    // A chart admits a triangle whose normal keeps a cosine of 0.293 to it.
    assert.ok(pixels >= 0.293 * full - slack, `triangle ${i / 3} is stretched`);
    finest = Math.max(finest, pixels / full);
  }
  assert.ok(finest > 0.99, `the finest triangle of the face keeps ${finest} of the texel's density`);
  const tilted = { face: 0, crease: 0, bare: 0, border: 0 };
  owned(drawn, size).forEach((t: number, i: number): void => {
    if (t >= 0 && [0, 1].some((c: number): boolean => Math.abs(relief[3 * i + c]! - 127.5) > 1)) ++tilted[kinds[t]!];
  });
  assert.ok(kinds.includes("bare") && tilted.bare === 0, `${tilted.bare} pixels off the face and the creases carry relief`);
  assert.ok(tilted.face > 0 && tilted.crease > 0, `${tilted.face} pixels of the face and ${tilted.crease} of the creases carry relief`);
});

test("each finish control changes only its own output", (): void => {
  const skin: ISkin = fixture(true);
  const plain: IHumanTexturedSkin = prepareHumanTexturedSkin(skin, finish(), SIZE);
  // Without marks the image holds the pores alone, and a full hollow leaves 0.92 of the blue light, 245 of 255.
  const pores: Uint8Array = read(plain, material(plain).baseColorTexture);
  assert.ok(pores.some((value: number): boolean => value < 255) && pores.every((value: number): boolean => value >= 245));
  for (let i: number = 0; i < pores.length; i += 3) assert.ok(pores[i]! >= pores[i + 1]! && pores[i + 1]! >= pores[i + 2]!);
  assert.equal(material(plain).roughness, 1);
  assert.equal(material(plain).ior, HUMAN_SKIN_SURFACE.index);
  assert.equal(material(plain).specularIntensity, 1);
  const gloss = read(plain, material(plain).metallicRoughnessTexture);
  const oil = read(plain, material(plain).specularIntensityTexture);
  const body = Math.round(255 * Math.sqrt(HUMAN_FACE_GLOSS.body.width));
  const triangles = owned(plain, SIZE);
  let bodyPixels = 0;
  triangles.forEach((triangle, i) => {
    if (triangle < 0) return;
    const source = plain.sources[mesh(plain).indices![3 * triangle]!]!;
    if (skin.coordinates[3 * source] !== 1) return;
    assert.equal(gloss[3 * i + 1], body);
    assert.equal(oil[2 * i + 1], Math.round(255 * 0.4));
    ++bodyPixels;
  });
  assert.ok(bodyPixels > 0);
  // The grain is one tile of 51.2 mm at the texel of the body.
  const grain: IAutoMovieMaterial["detailNormalTexture"] = material(plain).detailNormalTexture;
  assert.ok(typeof grain === "object" && grain !== null);
  assert.equal(grain.sampler!.wrapS, "repeat");
  const { positions: places, indices: corners, uvs: laid }: IAutoMovieMesh = mesh(plain);
  let widest: number = 0;
  for (let i: number = 0; i < corners!.length; i += 3) {
    const [a, b]: number[] = [corners![i]!, corners![i + 1]!];
    const along: number = Math.sqrt([0, 1, 2].map((c: number): number => places[3 * a! + c]! - places[3 * b! + c]!).reduce((sum, value) => sum + value * value, 0));
    const drawn: number = AutoMovieGeometryMath.hypot(laid![2 * a!]! - laid![2 * b!]!, laid![2 * a! + 1]! - laid![2 * b! + 1]!);
    widest = Math.max(widest, along / (drawn * grain.transform!.scale.x));
  }
  assert.ok(widest > 0.0511, `${widest}`);
  assert.ok(material(plain).subsurfaceRadius!.r > material(plain).subsurfaceRadius!.g);
  const oily: IHumanTexturedSkin = prepareHumanTexturedSkin(skin, finish({ oiliness: 1 }), SIZE);
  assert.equal(material(oily).specularIntensity, 1);
  const otherMaps = (drawn: IHumanTexturedSkin) =>
    drawn.model.images!.filter(({ id }) => !id.startsWith("human.oil."));
  assert.deepEqual(otherMaps(oily), otherMaps(plain));
  assert.notDeepEqual(read(oily, material(oily).specularIntensityTexture), oil);
  assert.deepEqual(material(oily).baseColor, material(plain).baseColor);

  // Wrinkles deepen the relief and leave the layout alone.
  const old: IHumanTexturedSkin = prepareHumanTexturedSkin(skin, finish({ wrinkles: 1 }), SIZE);
  assert.deepEqual(mesh(old).uvs, mesh(plain).uvs);
  function tilt(drawn: IHumanTexturedSkin): number {
    const pixels: Uint8Array = read(drawn, material(drawn).normalTexture);
    let sum: number = 0;
    for (let i: number = 0; i < pixels.length; i += 3)
      sum += AutoMovieGeometryMath.hypot(pixels[i]! - 128, pixels[i + 1]! - 128);
    return sum;
  }
  const young: IHumanTexturedSkin = prepareHumanTexturedSkin(skin, finish({ wrinkles: 0 }), SIZE);
  assert.ok(tilt(young) > 0 && tilt(old) > 1.3 * tilt(plain) && tilt(plain) > 1.3 * tilt(young));

  // Marks change the multiplier alone, and another seed moves them.
  const freckles: NonNullable<ReturnType<typeof finish>["appearance"]> = finish({
    marks: { freckle: { amount: 1, sizeMm: 6 } },
  }).appearance!;
  const marked: IHumanTexturedSkin = prepareHumanTexturedSkin(
    skin, { pigmentation: PIGMENT, appearance: freckles }, SIZE,
  );
  const spots: Uint8Array = read(marked, material(marked).baseColorTexture);
  assert.ok(spots.some((value: number): boolean => value < 200) && spots.some((value: number): boolean => value === 255));
  assert.deepEqual(
    read(marked, material(marked).normalTexture), read(plain, material(plain).normalTexture),
  );
  assert.deepEqual(mesh(marked).colors, mesh(plain).colors);
  const moved: IHumanTexturedSkin = prepareHumanTexturedSkin(
    skin, { pigmentation: PIGMENT, appearance: { ...freckles, skin: { ...freckles.skin!, seed: 9 } } }, SIZE,
  );
  assert.notDeepEqual(read(moved, material(moved).baseColorTexture), spots);
  assert.equal(
    new Set([...marked.model.images!, ...moved.model.images!].map((image: IAutoMovieImage): string => image.id)).size,
    15, "both share the gloss of the eyes alone",
  );
  // An id is a kind and a digest, so a published file shows no authored value.
  for (const image of moved.model.images!)
    assert.match(image.id, /^human\.(film|grain|iris|relief|marks|nail|oil)\.[0-9a-f]{16}$/u);
});

test("omitted groups keep the prepared look, and what cannot be drawn as asked is named", (): void => {
  const skin: ISkin = fixture(false);
  const bare: IHumanTexturedSkin = prepareHumanTexturedSkin(skin, {}, SIZE);
  assert.deepEqual(material(bare), skin.model.materials[0]);
  assert.equal(mesh(bare, "eye.globe"), skin.eyeMeshes[0]!.mesh);
  assert.deepEqual(bare.model.images, []);
  assert.deepEqual(bare.findings, []);
  // A number outside its range draws the nearest inside, and is named.
  const under: IHumanTexturedSkin = prepareHumanTexturedSkin(skin, finish({ wrinkles: -1 }), SIZE);
  assert.deepEqual(under.model, prepareHumanTexturedSkin(skin, finish({ wrinkles: 0 }), SIZE).model);
  assert.deepEqual(under.findings, [{ path: "skin.wrinkles", reason: "-1 is outside 0 to 1, and 0 is drawn." }]);
  // An image that does not hold the skin is drawn larger.
  assert.deepEqual(prepareHumanTexturedSkin(skin, finish(), 16).findings.map(({ path }): string => path), ["size"]);
});

test("the wall behind the lids continues the eyeball up to the edge of the margin", (): void => {
  const skin: ISkin = fixture(true);
  const { positions, normals, indices }: IAutoMovieMesh = skin.bodyMesh;
  // A cup behind one eye. The edge it shares with the margin has one corner of either owner.
  const count: number = positions.length / 3;
  const cup: readonly (readonly number[])[] = [
    [0.06, 1.63, 0.021], [0.06, 1.65, 0.021], [0.06, 1.65, 0.041], [0.06, 1.63, 0.041],
    // The margin runs from the shared edge towards the front.
    [0.09, 1.65, 0.021], [0.09, 1.65, 0.041],
    // The floor turns away from the eyeball, and stays wall because no margin touches this corner.
    [0.09, 1.63, 0.031],
  ];
  const wall: number[] = [0, 1, 2, 0, 2, 3, 0, 3, 6].map((v: number): number => v + count);
  const margin: number[] = [2, 1, 5, 1, 4, 5].map((v: number): number => v + count);
  const extended = (values: ArrayLike<number>, rows: readonly (readonly number[])[]): Float32Array =>
    Float32Array.from([...Array.from(values), ...rows.flat()]);
  const bodyMesh: IAutoMovieMesh = {
    ...skin.bodyMesh,
    targets: undefined, contact: undefined,
    skin: {
      ...skin.bodyMesh.skin!,
      boneIndices: Uint16Array.from([...skin.bodyMesh.skin!.boneIndices, ...cup.flatMap((): number[] => [0, 0, 0, 0])]),
      weights: extended(skin.bodyMesh.skin!.weights, cup.map((): number[] => [1, 0, 0, 0])),
    },
  };
  delete bodyMesh.targets;
  delete bodyMesh.contact;
  Object.assign(bodyMesh, {
    positions: extended(positions, cup),
    normals: extended(normals!, cup.map((): number[] => [1, 0, 0])),
    indices: Uint32Array.from([...indices!, ...wall, ...margin]),
  });
  const owners: string[] = [...skin.owners, "eye.pocket", "eyelid.right"];
  const coordinates: Float64Array = Float64Array.from([
    ...skin.coordinates, ...cup.flatMap((_: readonly number[], v: number): number[] => [v === 1 || v === 4 || v === 5 ? 3 : 2, 0, 0]),
  ]);
  const model: IAutoMovieModel = {
    ...skin.model,
    parts: skin.model.parts.map((part: IAutoMovieModel["parts"][number]): IAutoMovieModel["parts"][number] =>
      part.id === "body" ? { ...part, geometry: { type: "mesh", mesh: bodyMesh } } : part),
  };
  const stationSpans: Float64Array = Float64Array.of(...skin.stationSpans, 0, 0, 0, 0);
  const drawn: IHumanTexturedSkin = prepareHumanTexturedSkin({ ...skin, bodyMesh, owners, stationSpans, coordinates, model }, finish(), SIZE);
  const painted: IAutoMovieMesh = mesh(drawn);
  const { r, g, b }: IAutoMovieMaterial["baseColor"] = material(drawn).baseColor;
  const corner: [number, number, number] = [0, 0, 0];
  // The iris image has 1024 pixels, and the equator of the globe lies 0.45 of them from the centre.
  const equator: number = 12 / 5.85;
  const scale: number = equator / (0.45 * 1024);
  const pattern: number = deriveHumanSeed(skin.revision);
  const eyeCorners: readonly [number, number, number][] = (["right", "left"] as const).map(
    (side: "left" | "right"): [number, number, number] =>
      measureHumanConjunctiva(
        tintHumanSclera(1024, scale, resolveHumanEye(PIGMENT, side, pattern).seed, HUMAN_EYE_PATTERN),
        1024,
        scale,
        equator,
      ),
  );
  const wallTint: number[] = [0, 1, 2].map(
    (c: number): number => (eyeCorners[0]![c]! + eyeCorners[1]![c]!) / 2,
  );
  sampleHumanSclera(1.95, 0, equator, [0.94, 0.94, 0.95], wallTint, corner);
  const first: number = indices!.length;
  for (let i: number = 0; i < 15; ++i) {
    const v: number = painted.indices![first + i]!;
    const color: number[] = [r, g, b].map((base: number, c: number): number => base * painted.colors![3 * v + c]!);
    // The wall loses half its light behind the edge that it shares, and the lining of the lid is conjunctiva too.
    const source: number = [0, 1, 2, 0, 2, 3, 0, 3, 6, 2, 1, 5, 1, 4, 5][i]!;
    const share: number = i < 9 && source !== 1 && source !== 2 ? 0.5 : 1;
    const same: boolean = color.every((value: number, c: number): boolean => nclose(value, share * corner[c]!, 1e-6));
    assert.equal(same, i < 9 || source !== 2, `corner ${i}`);
  }
  // It lies within the face and has no relief.
  const relief: Uint8Array = read(drawn, material(drawn).normalTexture);
  let smooth: number = 0;
  owned(drawn, SIZE).forEach((t: number, i: number): void => {
    if (t < first / 3 || t >= first / 3 + 3) return;
    ++smooth;
    for (let c: number = 0; c < 2; ++c) assert.ok(Math.abs(relief[3 * i + c]! - 127.5) < 1, `pixel ${i} of the wall`);
  });
  assert.ok(smooth > 0);
});

test("Decouple regional skin gloss from nail presence and unnecessary eye preparation", (): void => {
  const skin = fixture(true, [0.02, 0.04, 0.03]);
  for (const count of [16, 32]) {
    let eyes = 0;
    const head = { get face(): undefined { ++eyes; return undefined; } };
    for (let i = 0; i < count; ++i) {
      const pigmentation = { ...PIGMENT, melanin: i / (2 * count) };
      const result = prepareHumanTexturedSkin({ ...skin, eyeMeshes: [] }, { pigmentation, head });
      assert.deepEqual(result.model.images, []);
      assert.equal(result.clipped, prepareHumanSkinAppearance({ ...skin, eyeMeshes: [] })(pigmentation)!.clipped);
    }
    assert.equal(eyes, 0);
    const restored = prepareHumanTexturedSkin(skin, { pigmentation: PIGMENT, head });
    assert.ok(eyes > 0);
    assert.deepEqual(restored, prepareHumanTexturedSkin(skin, { pigmentation: PIGMENT }));
    assert.equal(restored.model.images!.filter(({ id }) => id.startsWith("human.iris.")).length, 2);
  }
  // A disconnected nail may alter chart packing. Compare in surface space.
  for (const owners of [skin.owners, ["head", "finger.left.index.nail"]]) {
    const drawn = prepareHumanTexturedSkin({ ...skin, owners }, finish(), SIZE);
    const gloss = read(drawn, material(drawn).metallicRoughnessTexture);
    const oil = read(drawn, material(drawn).specularIntensityTexture);
    const expected = regional(skin, drawn, SIZE);
    const triangles = owned(drawn, SIZE);
    const indices = mesh(drawn).indices!;
    let probes = 0;
    triangles.forEach((t, i) => {
      if (t < 0 || skin.coordinates[3 * drawn.sources[indices[3 * t]!]!] !== 0) return;
      ++probes;
      assert.ok(Math.abs(gloss[3 * i + 1]! / 255 - expected[i]!) < HUMAN_SKIN_HOLLOW_GLOSS.roughness + 0.003);
      assert.ok(oil[2 * i + 1]! > 0);
    });
    assert.ok(probes > 32);
  }
});
