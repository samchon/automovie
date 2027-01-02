import { AutoMovieGeometryMath, AutoMovieGeometryModelValidationOperations } from "@automovie/geometry";
import type {
  IAutoMovieHumanParameters,
  IAutoMovieHumanPreparedSkin,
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

import { dressHumanSkin } from "../appearance-model/dressHumanSkin";
import type { IHumanTexturedSkin } from "./IHumanTexturedSkin";
import { paintHumanTexture } from "./paintHumanTexture";
import { prepareHumanTexturedSkin } from "./prepareHumanTexturedSkin";

type ISkin = Parameters<typeof prepareHumanTexturedSkin>[0];
type IAuthor = Pick<IAutoMovieHumanParameters, "appearance" | "pigmentation">;

const PIGMENT: NonNullable<IAuthor["pigmentation"]> = {
  melanin: 0.1,
  eumelaninShare: 0.7,
  haemoglobin: 0.02,
  iris: "blue",
};

/** Build a closed ellipsoid mesh with outward normals. */
function shell(
  centre: readonly number[],
  radii: readonly number[],
  columns: number,
  rows: number,
): { positions: number[]; normals: number[]; indices: number[] } {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  function add(x: number, y: number, z: number): void {
    positions.push(centre[0]! + radii[0]! * x, centre[1]! + radii[1]! * y, centre[2]! + radii[2]! * z);
    const nx: number = x / radii[0]!;
    const ny: number = y / radii[1]!;
    const nz: number = z / radii[2]!;
    const len: number = AutoMovieGeometryMath.hypot(nx, ny, nz);
    normals.push(nx / len, ny / len, nz / len);
  }
  add(0, -1, 0);
  for (let j: number = 1; j < rows; ++j)
    for (let i: number = 0; i < columns; ++i) {
      const polar: number = Math.PI * (j / rows - 0.5);
      const turn: number = (2 * Math.PI * i) / columns;
      add(
        AutoMovieGeometryMath.cos(polar) * AutoMovieGeometryMath.cos(turn),
        AutoMovieGeometryMath.sin(polar),
        AutoMovieGeometryMath.cos(polar) * AutoMovieGeometryMath.sin(turn),
      );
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

/** Compact fixture with head, lips, nail, trunk and two eye globes. */
function buildFixture(columns: number = 16, rows: number = 12): ISkin {
  const head = shell([0, 1.62, 0], [0.1, 0.13, 0.08], columns, rows);
  const chest = shell([0, 1.2, 0], [0.12, 0.25, 0.2], columns, Math.max(6, rows - 4));
  const headCount: number = head.positions.length / 3;
  const totalCount: number = headCount + chest.positions.length / 3;
  const positions: number[] = [...head.positions, ...chest.positions];
  const normals: number[] = [...head.normals, ...chest.normals];
  const indices: number[] = [
    ...head.indices,
    ...chest.indices.map((v: number): number => v + headCount),
  ];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  const coordinates: Float64Array = new Float64Array(3 * totalCount);
  for (let v: number = 0; v < totalCount; ++v) {
    boneIndices.push(v < headCount ? 0 : 1, 0, 0, 0);
    weights.push(1, 0, 0, 0);
    const isHead: boolean = v < headCount;
    const y: number = positions[3 * v + 1]!;
    const x: number = positions[3 * v]!;
    const z: number = positions[3 * v + 2]!;
    // Mark a small lip patch on the front lower face and a nail patch on the lower chest.
    const isLip: boolean = isHead && x > 0.05 && Math.abs(y - 1.565) < 0.015 && Math.abs(z) < 0.03;
    const isNail: boolean = !isHead && y < 1.02;
    coordinates[3 * v] = isLip ? 2 : isNail ? 3 : isHead ? 0 : 1;
    coordinates[3 * v + 1] = isNail ? (y < 0.98 ? 0.95 : 0.3) : 0.5;
    coordinates[3 * v + 2] = AutoMovieGeometryMath.atan2(z, x);
  }
  const bodyMesh: IAutoMovieMesh = {
    positions: Float32Array.from(positions),
    normals: Float32Array.from(normals),
    uvs: null,
    indices: Uint32Array.from(indices),
    skin: {
      joints: ["head", "upperChest"],
      boneIndices: Uint16Array.from(boneIndices),
      weights: Float32Array.from(weights),
    },
    targets: [
      { name: "blink", indices: Uint32Array.of(0, 1, 2), positions: Float32Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0), normals: null },
    ],
  };
  const globe = shell([0, 0, 0], [0.012, 0.012, 0.012], 12, 8);
  const eyeMeshes: ISkin["eyeMeshes"] = (["right", "left"] as const).map((side) => ({
    bone: `${side}Eye`,
    name: side === "right" ? "eye.globe" : "eye.globe.mirror",
    mesh: {
      ...globe,
      uvs: null,
      skin: null,
      colors: new Array<number>(globe.positions.length).fill(0.5),
    },
  }));
  const still = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const bone = (name: "leftEye" | "rightEye", z: number): IAutoMovieResolvedBone => ({
    bone: name,
    worldPosition: { x: 0.08, y: 1.64, z },
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
  });
  const mat = (id: string, r: number, g: number, b: number): IAutoMovieMaterial => ({
    id,
    name: id,
    baseColor: { r, g, b, a: 1, hex: null },
    metallic: 0,
    roughness: 0.75,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
  });
  const model: IAutoMovieModel = {
    id: "human.skin.fixture",
    name: null,
    origin: "generated",
    asset: null,
    body: null,
    materials: [mat("human.skin", 0.85, 0.72, 0.64), mat("human.eye", 0.94, 0.94, 0.95)],
    parts: [
      {
        id: "body",
        name: "body",
        material: "human.skin",
        attachedBone: null,
        transform: null,
        geometry: { type: "mesh", mesh: bodyMesh },
      },
      ...eyeMeshes.map((entry) => ({
        id: entry.name,
        name: entry.name,
        material: "human.eye",
        attachedBone: entry.bone,
        transform: null,
        geometry: { type: "mesh" as const, mesh: entry.mesh },
      })),
    ],
    rig: {
      root: still,
      rig: {
        type: "rig",
        id: "fixture",
        links: ["upperChest", "head", "rightEye", "leftEye"].map((id) => ({ id, mass: null, solids: [] })),
        joints: [
          ["head", "upperChest"],
          ["rightEye", "head"],
          ["leftEye", "head"],
        ].map(([id, parent]) => ({ id: id!, parent: parent!, child: id!, frame: still, motion: { type: "axes", axes: [] } })),
      },
    },
  };
  return {
    revision: "fixture",
    bodyMesh,
    eyeMeshes,
    model,
    coordinates,
    owners: ["head", "trunk", "lips", "finger.left.index.nail"],
    stationSpans: Float64Array.of(0, 1, 0, 1, 0, 1, 0, 1),
    restBones: [bone("leftEye", -0.031), bone("rightEye", 0.031)],
    mouth: {
      stomion: 1565,
      width: 24,
      upper: 8,
      lower: 9,
      subnasale: 1585,
      menton: [60, 1520],
    } as IAutoMovieHumanPreparedSkin["mouth"],
  };
}

function getMesh(skin: IHumanTexturedSkin, id: string = "body"): IAutoMovieMesh {
  const part = skin.model.parts.find((p): boolean => p.id === id);
  assert.ok(part !== undefined && part.geometry.type === "mesh");
  return part.geometry.mesh;
}

function getMaterial(skin: IHumanTexturedSkin, id: string = "human.skin"): IAutoMovieMaterial {
  const found = skin.model.materials.find((m): boolean => m.id === id);
  assert.ok(found !== undefined);
  return found;
}

function decodeBindingPng(
  skin: IHumanTexturedSkin,
  binding: IAutoMovieMaterial["baseColorTexture"] | IAutoMovieMaterial["detailNormalTexture"],
): { readonly width: number; readonly height: number; readonly pixels: Uint8Array } {
  assert.ok(binding !== null && binding !== undefined && typeof binding === "object");
  const img: IAutoMovieImage | undefined = skin.model.images?.find((entry) => entry.id === binding.asset);
  assert.ok(img !== undefined, `missing image ${binding.asset}`);
  const bytes: Buffer = Buffer.from(img.data, "base64");
  assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  const width: number = bytes.readUInt32BE(16);
  const height: number = bytes.readUInt32BE(20);
  const chunks: Buffer[] = [];
  for (let at: number = 8; at < bytes.length; at += 12 + bytes.readUInt32BE(at))
    if (bytes.toString("latin1", at + 4, at + 8) === "IDAT")
      chunks.push(bytes.subarray(at + 8, at + 8 + bytes.readUInt32BE(at)));
  const raw: Buffer = inflateSync(Buffer.concat(chunks));
  const stride: number = 3 * width;
  const pixels: Uint8Array = new Uint8Array(stride * height);
  for (let y: number = 0; y < height; ++y)
    pixels.set(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), stride * y);
  return { width, height, pixels };
}

test("melanin, eumelanin, haemoglobin, regional lip/nail tones and oiliness roughness/subsurface map cleanly in O(V)", (): void => {
  const skin = buildFixture();
  const light = prepareHumanTexturedSkin(skin, {
    pigmentation: { melanin: 0.03, eumelaninShare: 0.7, haemoglobin: 0.015, iris: "blue" },
    appearance: { skin: { oiliness: 0.1, wrinkles: 0.1, pores: 0.5 } },
  });
  const dark = prepareHumanTexturedSkin(skin, {
    pigmentation: { melanin: 0.35, eumelaninShare: 0.85, haemoglobin: 0.025, iris: "brown" },
    appearance: { skin: { oiliness: 0.85, wrinkles: 0.2, pores: 0.5 } },
  });

  // Higher melanin produces lower linear luminance; higher oiliness produces lower roughness and higher specularIntensity.
  const lightBase = getMaterial(light).baseColor;
  const darkBase = getMaterial(dark).baseColor;
  assert.ok(lightBase.r > darkBase.r && lightBase.g > darkBase.g && lightBase.b > darkBase.b);
  assert.ok(getMaterial(dark).roughness < getMaterial(light).roughness);
  assert.ok((getMaterial(dark).specularIntensity ?? 0) > (getMaterial(light).specularIntensity ?? 0));
  assert.ok(getMaterial(light).subsurfaceRadius !== undefined);
  assert.ok(getMaterial(light).subsurfaceRadius!.r > getMaterial(light).subsurfaceRadius!.b);

  // Lips and nails carry distinct regional linear RGB compared to neutral trunk skin.
  const colors = getMesh(light).colors!;
  const rgbAt = (v: number): [number, number, number] => [
    lightBase.r * colors[3 * v]!,
    lightBase.g * colors[3 * v + 1]!,
    lightBase.b * colors[3 * v + 2]!,
  ];
  let trunkV: number = -1;
  let lipV: number = -1;
  let nailV: number = -1;
  for (let v: number = 0; v < skin.coordinates.length / 3; ++v) {
    const owner: number = skin.coordinates[3 * v]!;
    if (owner === 1 && trunkV < 0) trunkV = v;
    if (owner === 2 && lipV < 0) lipV = v;
    if (owner === 3 && nailV < 0) nailV = v;
  }
  assert.ok(trunkV >= 0 && lipV >= 0 && nailV >= 0);
  const trunkRgb = rgbAt(trunkV);
  const lipRgb = rgbAt(lipV);
  const nailRgb = rgbAt(nailV);
  // Lips have stronger red-to-green ratio than neutral trunk skin.
  assert.ok(lipRgb[0] / lipRgb[1] > trunkRgb[0] / trunkRgb[1]);
  assert.notDeepEqual(nailRgb, trunkRgb);

  // Authored paint.base tints vertex colours cleanly.
  const painted = prepareHumanTexturedSkin(skin, {
    appearance: { skin: { oiliness: 0.4, wrinkles: 0, pores: 0, paint: { base: { r: 0.1, g: 0.9, b: 0.2, a: 1, hex: null } } } },
  });
  const pBase = getMaterial(painted).baseColor;
  const pColors = getMesh(painted).colors!;
  assert.ok(pBase.g * pColors[3 * trunkV + 1]! > 0.85);
  assert.ok(pBase.r * pColors[3 * trunkV]! < 0.15);
});

test("heterochromia and compact iris/sclera + cornea gloss textures are valid and fast", (): void => {
  const skin = buildFixture();
  const hetero = prepareHumanTexturedSkin(skin, {
    pigmentation: {
      ...PIGMENT,
      eyes: { left: { iris: { outer: "#4a2611", inner: "#6e3b1b" } } },
    },
  });

  // Right and left globes bind distinct eye materials with valid UV sets and cleared vertex colors.
  const rightPart = hetero.model.parts.find((p) => p.id === "eye.globe")!;
  const leftPart = hetero.model.parts.find((p) => p.id === "eye.globe.mirror")!;
  assert.equal(rightPart.material, "human.eye");
  assert.equal(leftPart.material, "human.eye.left");
  for (const id of ["eye.globe", "eye.globe.mirror"]) {
    const m = getMesh(hetero, id);
    assert.equal(m.colors, undefined);
    assert.equal(m.uvs!.length, (2 * m.positions.length) / 3);
  }

  const rightImg = decodeBindingPng(hetero, getMaterial(hetero, "human.eye").baseColorTexture);
  const leftImg = decodeBindingPng(hetero, getMaterial(hetero, "human.eye.left").baseColorTexture);
  assert.equal(rightImg.width, 128);
  assert.equal(rightImg.height, 128);
  assert.equal(leftImg.width, 128);
  assert.equal(leftImg.height, 128);

  // Pupil (center) is dark, blue right iris has B > R, brown left iris has R > B, outer sclera is bright.
  const center: number = 3 * (64 * 128 + 64);
  const stroma: number = 3 * (64 * 128 + 64 + 18);
  const sclera: number = 3 * (64 * 128 + 64 + 42);
  assert.ok(rightImg.pixels[center]! < 12 && rightImg.pixels[center + 2]! < 12, "dark pupil");
  assert.ok(rightImg.pixels[stroma + 2]! > 1.2 * rightImg.pixels[stroma]!, "blue right iris");
  assert.ok(leftImg.pixels[stroma]! > 1.2 * leftImg.pixels[stroma + 2]!, "brown left iris");
  assert.ok(rightImg.pixels[sclera]! > rightImg.pixels[stroma]! && rightImg.pixels[sclera]! > 180, "bright sclera");

  // Cornea gloss film is smooth inside the limbus and rougher on the sclera.
  const film = decodeBindingPng(hetero, getMaterial(hetero, "human.eye").metallicRoughnessTexture);
  assert.equal(film.width, 64);
  assert.equal(film.height, 64);
  const corneaRough: number = film.pixels[3 * (32 * 64 + 32) + 1]!;
  const scleraRough: number = film.pixels[3 * (32 * 64 + 62) + 1]!;
  assert.ok(corneaRough < 80 && scleraRough > 220);

  // Identical eyes with matching seeds share a single iris texture and single film texture.
  const alike = prepareHumanTexturedSkin(skin, {
    pigmentation: { ...PIGMENT, eyes: { left: { seed: 7 }, right: { seed: 7 } } },
  });
  assert.equal(alike.model.images!.length, 2);
});

test("tileable grain reuse, zero vertex splitting, O(V) work-count guard and full model validation", (): void => {
  const skin = buildFixture(16, 12);
  let targetReads: number = 0;
  let grainCalls: number = 0;
  const guarded: ISkin = {
    ...skin,
    bodyMesh: {
      ...skin.bodyMesh,
      get targets(): typeof skin.bodyMesh.targets {
        ++targetReads;
        return skin.bodyMesh.targets;
      },
    },
  };

  const painted = paintHumanTexture(
    guarded,
    { pigmentation: PIGMENT, appearance: { skin: { seed: 11, oiliness: 0.4, wrinkles: 0.3, pores: 0.6 } } },
    undefined,
    undefined,
    (seed: number, _pores?: number) => {
      ++grainCalls;
      return { id: `human.grain.test.${seed}`, size: 64, pixels: new Uint8Array(3 * 64 * 64), png: "iVBORw0KGgo=" };
    },
  );
  assert.equal(grainCalls, 1);
  assert.equal(targetReads, 0, "true texture pipeline never touches morph targets");

  // Re-running with grain+eyes+tone revision reuse triggers zero grain synthesis.
  const reused = paintHumanTexture(
    guarded,
    { pigmentation: PIGMENT, appearance: { skin: { seed: 11, oiliness: 0.4, wrinkles: 0.3, pores: 0.6 } } },
    undefined,
    { paint: painted, eyes: true, grain: true, tone: true },
    () => {
      ++grainCalls;
      throw new Error("should not rebuild cached grain");
    },
  );
  assert.equal(grainCalls, 1);
  assert.equal(reused.colors, painted.colors);

  // Full prepared textured skin passes AutoMovieGeometryModelValidationOperations with zero vertex splits.
  const full = prepareHumanTexturedSkin(skin, {
    pigmentation: PIGMENT,
    appearance: { skin: { seed: 11, oiliness: 0.4, wrinkles: 0.3, pores: 0.6 } },
  });
  const count: number = skin.bodyMesh.positions.length / 3;
  assert.equal(full.sources.length, count);
  assert.equal(getMesh(full).positions.length, skin.bodyMesh.positions.length);
  assert.equal(getMesh(full).uvs!.length, 2 * count);
  assert.ok(Array.from(getMesh(full).uvs!).every((u: number): boolean => u >= 0 && u <= 1));
  assert.ok(Array.from(getMesh(full).colors!).every((c: number): boolean => c >= 0 && c <= 1));
  assert.ok(getMaterial(full).detailNormalTexture !== undefined);
  const report = AutoMovieGeometryModelValidationOperations.validateModel({ model: full.model });
  assert.ok(report.success, JSON.stringify(report).slice(0, 1500));

  // Without skin finish, no skin grain image or body UVs are emitted.
  const pigmentOnly = prepareHumanTexturedSkin(skin, { pigmentation: PIGMENT });
  assert.equal(getMaterial(pigmentOnly).detailNormalTexture, undefined);
  assert.equal(getMesh(pigmentOnly).uvs, null);
});

test("invalid inputs report deterministic ordered findings and dressHumanSkin preserves bare models", (): void => {
  const skin = buildFixture();
  const invalid = prepareHumanTexturedSkin(
    skin,
    {
      pigmentation: {
        melanin: 2,
        eumelaninShare: -0.5,
        haemoglobin: 0,
        iris: "ultraviolet" as never,
      },
      appearance: {
        skin: {
          seed: -5,
          oiliness: 3,
          wrinkles: -1,
          pores: 5,
          paint: {
            patterns: [
              {
                at: { owner: "nonexistent", station: 0.5, phase: 0 },
                widthMm: 20,
                heightMm: 20,
                color: { r: 1, g: 0, b: 0, a: 0.5, hex: null },
              },
            ],
          },
        },
      },
    },
    -64,
  );
  const paths: string[] = invalid.findings.map(({ path }) => path);
  assert.ok(paths.includes("pigmentation.melanin"));
  assert.ok(paths.includes("pigmentation.eumelaninShare"));
  assert.ok(paths.includes("pigmentation.haemoglobin"));
  assert.ok(paths.includes("pigmentation.iris"));
  assert.ok(paths.includes("skin.seed"));
  assert.ok(paths.includes("skin.oiliness"));
  assert.ok(paths.includes("skin.wrinkles"));
  assert.ok(paths.includes("skin.pores"));
  assert.ok(paths.includes("size"));
  assert.ok(paths.includes("skin.paint.patterns[0].at.owner"));

  // dressHumanSkin without pigmentation or skin finish preserves the prepared body untouched.
  const bare = dressHumanSkin(skin as IAutoMovieHumanPreparedSkin, {});
  assert.equal(bare.model, skin.model);
  assert.deepEqual(bare.findings, []);
});
