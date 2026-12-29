import { AutoMovieGeometryFilmShading } from "@automovie/geometry";
import { layHumanSkinTone } from "./layHumanSkinTone";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import { HUMAN_FACE_GLOSS } from "./HUMAN_FACE_GLOSS";
import { HUMAN_SKIN_SURFACE } from "./HUMAN_SKIN_SURFACE";
import { nclose } from "@automovie/config";
import type {
  AutoMovieHumanIrisColor,
  AutoMovieVector3Tuple,
  IAutoMovieHumanPigmentation,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_MOUTH_MATERIALS } from "./HUMAN_MOUTH_MATERIALS";
import type { IHumanSkinAppearanceProfile } from "./IHumanSkinAppearanceProfile";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinPaint } from "./IHumanSkinPaint";
import { prepareHumanSkinAppearance } from "./prepareHumanSkinAppearance";
import { HUMAN_SKIN_REGIONS } from "./HUMAN_SKIN_REGIONS";
import type { IHumanSkinSurface } from "./IHumanSkinSurface";
import { prepareHumanSkinTone } from "./prepareHumanSkinTone";
import { weighHumanSkinNear } from "./weighHumanSkinNear";
import { weighHumanSkinRegions } from "./weighHumanSkinRegions";
import type { IHumanSkinRegion } from "./IHumanSkinRegion";

/** Colours of the skin and of the lining of the mouth in the fixture, linear RGB. */
const BASE: AutoMovieVector3Tuple = [0.85, 0.72, 0.64];
const LINING: AutoMovieVector3Tuple = [0.66, 0.3, 0.29];
const TINT: AutoMovieVector3Tuple = [LINING[0] / BASE[0], LINING[1] / BASE[1], LINING[2] / BASE[2]];

interface IFixture {
  readonly skin: IHumanSkinAppearanceSkin;
  readonly at: Readonly<Record<string, number>>;
}

/**
 * A mouth cut from the skin, labelled probes around
 * it, one palm per hand and a right foot, in metres with +X forward, +Y up
 * and +Z wearer right. Upper and lower vermilion heights are 8 and 9 mm.
 */
function fixture(): IFixture {
  const owners: string[] = ["trunk", "mouth.slit", "mouth.sac", "arm", "leg", "finger.left.index.nail"];
  const joints: string[] = ["head", "rightHand", "rightLowerArm", "leftIndexProximal", "rightFoot", "rightToes"];
  const positions: number[] = [];
  const normals: number[] = [];
  const coordinates: number[] = [];
  const colors: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  const indices: number[] = [];
  const at: Record<string, number> = {};
  function vertex(
    owner: number, phase: number, point: AutoMovieVector3Tuple, normal: AutoMovieVector3Tuple,
    binding: [string, number][] = [["head", 1]], tint: AutoMovieVector3Tuple = [1, 1, 1],
  ): number {
    coordinates.push(owner, 0, phase);
    normals.push(...normal);
    colors.push(...tint);
    for (let s: number = 0; s < 4; ++s) {
      boneIndices.push(joints.indexOf(binding[s]?.[0] ?? "head"));
      weights.push(binding[s]?.[1] ?? 0);
    }
    return positions.push(...point) / 3 - 1;
  }
  const count: number = 16;
  const rim: number[] = [];
  const band: number[] = [];
  for (let i: number = 0; i < count; ++i) {
    const angle: number = (2 * Math.PI * i) / count;
    const z: number = 0.025 * AutoMovieGeometryMath.cos(angle);
    rim.push(vertex(0, -10 * z, [0.1, 0.004 * AutoMovieGeometryMath.sin(angle), z], [1, 0, 0]));
    band.push(vertex(1, angle, [0.095, 0.003 * AutoMovieGeometryMath.sin(angle), 0.02 * AutoMovieGeometryMath.cos(angle)], [1, 0, 0], undefined, TINT));
  }
  for (let i: number = 0; i < count; ++i) indices.push(rim[i]!, rim[(i + 1) % count]!, band[i]!);
  at.band = band[4]!;
  at.sac = vertex(2, 0, [0.08, 0, 0], [1, 0, 0], undefined, TINT);
  at.upper = vertex(0, 0, [0.1, 0.008, 0], [1, 0, 0]);
  at.border = vertex(0, 0, [0.1, 0.012, 0], [1, 0, 0]);
  at.philtrum = vertex(0, 0, [0.1, 0.013, 0], [1, 0, 0]);
  at.lower = vertex(0, 0, [0.1, -0.009, 0], [1, 0, 0]);
  at.cheek = vertex(0, 0, [0.1, 0.03, 0.05], [1, 0, 0]);
  at.palm = vertex(3, 0, [0.01, 0.76, 0.3], [1, 0, 0], [["rightHand", 1]]);
  at.back = vertex(3, 0, [-0.01, 0.76, 0.3], [-1, 0, 0], [["rightHand", 1]]);
  at.border2 = vertex(3, 0, [0, 0.76, 0.31], [0, 0, 1], [["rightHand", 1]]);
  at.wrist = vertex(3, 0, [0.01, 0.8, 0.3], [1, 0, 0], [["rightHand", 0.6], ["rightLowerArm", 0.4]]);
  at.left = vertex(3, 0, [0.01, 0.72, -0.3], [1, 0, 0], [["leftIndexProximal", 1]]);
  at.sole = vertex(4, 0, [0.05, 0, 0.1], [0, -1, 0], [["rightFoot", 1]]);
  at.top = vertex(4, 0, [0.05, 0.06, 0.1], [0, 1, 0], [["rightFoot", 1]]);
  at.toe = vertex(4, 0, [0.18, 0, 0.1], [0, -0.8, 0.6], [["rightToes", 1]]);
  // Stations 2 to 7 of a nail, on a finger whose nail faces the palm's way.
  for (const [name, station] of [["root", 2], ["bed", 5], ["free", 7]] as const) {
    at[name] = vertex(5, 0, [0.012, 0.7 - 0.002 * station, -0.3], [1, 0, 0], [["leftIndexProximal", 1]]);
    coordinates[3 * at[name]! + 1] = (station - 2) / 5;
  }
  function bone(name: IAutoMovieResolvedBone["bone"], position: AutoMovieVector3Tuple): IAutoMovieResolvedBone {
    return {
      bone: name,
      worldPosition: { x: position[0], y: position[1], z: position[2] },
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  }
  return {
    at,
    skin: {
      revision: "fixture",
      owners,
      stationSpans: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 7),
      coordinates: Float64Array.from(coordinates),
      bodyMesh: {
        positions, normals, colors, indices, uvs: null,
        skin: { joints, boneIndices, weights },
      },
      eyeMeshes: [{
        bone: "rightEye", name: "eye.globe",
        // Pupil, a stroma vertex 4 mm off the gaze axis, equator and back.
        mesh: {
          positions: [0.012, 0, 0, Math.sqrt((0.012 * 0.012) - (0.004 * 0.004)), 0.004, 0, 0, 0.012, 0, -0.012, 0, 0],
          normals: null, uvs: null, indices: null, skin: null,
        },
      }],
      restBones: [
        bone("rightHand", [0, 0.8, 0.3]), bone("rightIndexProximal", [0, 0.72, 0.31]),
        bone("rightLittleProximal", [0, 0.72, 0.27]), bone("leftHand", [0, 0.8, -0.3]),
        bone("leftIndexProximal", [0, 0.72, -0.31]), bone("leftLittleProximal", [0, 0.72, -0.27]),
      ],
      mouth: { upper: 8, lower: 9 },
      model: {
        materials: ([["human.skin", BASE], ["human.mucosa", LINING]] as const).map(([id, [r, g, b]]) => ({
          id, name: id, metallic: 0, roughness: 0.75, emissive: null,
          opacity: 1, baseColorTexture: null, baseColor: { r, g, b, a: 1, hex: null },
        })),
      },
    },
  };
}

function pigment(melanin: number, iris: AutoMovieHumanIrisColor = "brown", share: number = 0.7): IAutoMovieHumanPigmentation {
  return { melanin, eumelaninShare: share, haemoglobin: 0.012, iris };
}

test("a region enters its layer once and both hiding neighbours leave one share below", (): void => {
  const { skin }: IFixture = fixture();
  const count: number = skin.coordinates.length / 3;
  let reads: number = 0;
  const region = (name: string, layer: number, value: number | null, imaged?: string): IHumanSkinRegion => ({
    name,
    pigment: { melanin: 1, haemoglobin: 1 },
    get layer(): number {
      ++reads;
      return layer;
    },
    hides: true,
    ...(imaged && { imaged }),
    weigh: () => value === null ? null : new Float32Array(count).fill(value),
  });
  const table: IHumanSkinRegion[] = [
    region("under", 0, 0.5), region("first", 2, 0.25, "under"), region("absent", 3, null), region("second", 2, 0.125),
  ];
  for (const imaged of [false, true]) {
    reads = 0;
    const { weights, missing } = weighHumanSkinRegions(skin, table, 0, imaged);
    assert.deepEqual(missing, ["absent"]);
    for (let v: number = 0; v < count; ++v)
      assert.deepEqual(weights.map((w) => w[v]), [imaged ? 0.5625 : 0.3125, imaged ? 0 : 0.25, 0, 0.125]);
    assert.equal(reads, table.length);
  }
  reads = 0;
  assert.deepEqual(weighHumanSkinRegions(skin, [], 0, false).weights, []);
  assert.equal(reads, 0);
});

/** Drawn colour of one vertex: the base times its listed or unit factor. */
function drawn(paint: IHumanSkinPaint, vertex: number): AutoMovieVector3Tuple | undefined {
  const row: number = paint.vertices.indexOf(vertex);
  if (row < 0) return undefined;
  return [0, 1, 2].map((k: number): number => paint.base![k]! * paint.factors[3 * row + k]!) as AutoMovieVector3Tuple;
}

function redness(color: readonly number[]): number {
  return color[0]! / color[1]!;
}

function luminance(color: readonly number[]): number {
  return 0.2126 * color[0]! + 0.7152 * color[1]! + 0.0722 * color[2]!;
}

test("omitted groups keep the prepared appearance without scanning the surface", (): void => {
  const profile: IHumanSkinAppearanceProfile = { regions: 0, tones: 0, irises: 0 };
  const read: ReturnType<typeof prepareHumanSkinAppearance> = prepareHumanSkinAppearance(fixture().skin, profile);
  assert.equal(read(), undefined);
  const dry: IHumanSkinPaint = read(undefined, { oiliness: 0 })!;
  const oily: IHumanSkinPaint = read(undefined, { oiliness: 1 })!;
  for (const paint of [dry, oily]) {
    assert.equal(paint.base, null);
    assert.equal(paint.vertices.length + paint.factors.length + paint.eyes.length, 0);
  }
  // Oil scales the reflection of one rough dielectric: microfacet width 0.274,
  // the square of perceptual roughness, and index 1.4.
  for (const paint of [dry, oily]) {
    assert.ok(nclose((paint.roughness! * paint.roughness!), HUMAN_FACE_GLOSS.body.width, 1e-12));
    assert.equal(paint.ior, HUMAN_SKIN_SURFACE.index);
  }
  assert.deepEqual([dry.specularIntensity, oily.specularIntensity], [0, 1]);
  assert.equal(read(undefined, { oiliness: 1 }), oily);
  assert.deepEqual(profile, { regions: 0, tones: 0, irises: 0 });
});

test("more melanin is darker in every channel, whatever its kind", (): void => {
  const read: ReturnType<typeof prepareHumanSkinAppearance> = prepareHumanSkinAppearance(fixture().skin);
  for (const share of [0, 0.7, 1]) {
    let lighter: readonly number[] = [1, 1, 1];
    for (const melanin of [0, 0.02, 0.1, 0.25, 0.43]) {
      const { base }: IHumanSkinPaint = read(pigment(melanin, "brown", share))!;
      for (let k: number = 0; k < 3; ++k)
        assert.ok(base![k]! < lighter[k]!, `${share} ${melanin} ${k}`);
      lighter = [...base!];
    }
  }
});

test("two people of different pigment have mouths of one colour", (): void => {
  const { skin, at }: IFixture = fixture();
  const read: ReturnType<typeof prepareHumanSkinAppearance> = prepareHumanSkinAppearance(skin);
  for (const melanin of [0, 0.43]) {
    const paint: IHumanSkinPaint = read(pigment(melanin))!;
    for (const vertex of [at.band!, at.sac!]) {
      const color: AutoMovieVector3Tuple = drawn(paint, vertex)!;
      // One binary32 factor rounding: relative 2^-24 of a value below 2.
      for (let k: number = 0; k < 3; ++k) assert.ok(nclose(color[k]!, LINING[k]!, 2e-7), `${melanin} ${k}`);
    }
  }
});

test("a skin without a material for the lining takes the usual one", (): void => {
  const { skin, at }: IFixture = fixture();
  const paint: IHumanSkinPaint = prepareHumanSkinAppearance({ ...skin, model: { materials: [] } })(pigment(0))!;
  const { r, g, b } = HUMAN_MOUTH_MATERIALS.find(({ id }) => id === "human.mucosa")!.baseColor;
  drawn(paint, at.sac!)!.forEach((value: number, c: number): void => assert.ok(nclose(value, [r, g, b][c]!, 2e-7)));
});

test("parted lips show their own colour behind the rim, on fair and on dark skin", (): void => {
  const { skin, at }: IFixture = fixture();
  // The band's middle comes within 2.3 mm of the rim, where lips at rest stand open.
  const positions: number[] = [...skin.bodyMesh.positions];
  positions[3 * at.band!] = 0.098;
  const near: IHumanSkinAppearanceSkin = { ...skin, bodyMesh: { ...skin.bodyMesh, positions } };
  for (const melanin of [0, 0.43]) {
    const paint: IHumanSkinPaint = prepareHumanSkinAppearance(near)(pigment(melanin))!;
    drawn(paint, at.band!)!.forEach((value: number, c: number): void =>
      assert.ok(nclose(value, prepareHumanSkinTone(pigment(melanin).eumelaninShare)(pigment(melanin)).regions.lip!.rgb[c]!, 1e-6), `${melanin} ${c}`));
    // An image colours the lips there too, so the vertex keeps the skin under it.
    const imaged: IHumanSkinPaint = prepareHumanSkinAppearance(near, undefined, true)(pigment(melanin))!;
    drawn(imaged, at.band!)!.forEach((value: number, c: number): void =>
      assert.ok(nclose(value, imaged.base![c]!, 1e-6)));
    // The mouth behind keeps its colour.
    drawn(paint, at.sac!)!.forEach((value: number, c: number): void => assert.ok(nclose(value, LINING[c]!, 2e-7)));
  }
});

test("a mark over all of the skin changes each region's own pigments", (): void => {
  const { skin, at }: IFixture = fixture();
  const read: ReturnType<typeof prepareHumanSkinAppearance> = prepareHumanSkinAppearance(skin);
  const own: IHumanSkinPaint = read(pigment(0.43))!;
  const same = { scale: 1, add: 0 };
  const bare: IHumanSkinPaint = read(pigment(0.43), undefined, { melanin: { scale: 0, add: 0 }, haemoglobin: same })!;
  // A palm and an arm end at one colour, and the lining is no skin.
  for (const name of ["palm", "sole"])
    drawn(bare, at[name]!)!.forEach((value: number, c: number): void => assert.ok(nclose(value, bare.base![c]!, 1e-6), name));
  assert.deepEqual(bare.base, prepareHumanSkinAppearance(skin)(pigment(0))!.base);
  drawn(bare, at.sac!)!.forEach((value: number, c: number): void => assert.ok(nclose(value, LINING[c]!, 2e-7)));
  assert.equal(bare.vertices, own.vertices);
  assert.deepEqual(bare.eyes, []);
  // It neither replaces nor needs the retained result.
  assert.equal(read(pigment(0.43)), own);
  assert.deepEqual(prepareHumanSkinAppearance(skin)(pigment(0.43), undefined, { melanin: { scale: 0, add: 0 }, haemoglobin: same }), bare);
});

test("vermilion and glabrous skin blend at their anatomical boundaries", (): void => {
  const { skin, at }: IFixture = fixture();
  const paint: IHumanSkinPaint = prepareHumanSkinAppearance(skin)(pigment(0.43))!;
  const base: readonly number[] = paint.base!;
  const upper: AutoMovieVector3Tuple = drawn(paint, at.upper!)!;
  const lower: AutoMovieVector3Tuple = drawn(paint, at.lower!)!;
  const border: AutoMovieVector3Tuple = drawn(paint, at.border!)!;
  // Blood absorbs green, so the vermilion is redder than the cheek.
  assert.ok(redness(upper) > redness(base) && redness(lower) > redness(base));
  // Both lips take the colour of their own pigments.
  prepareHumanSkinTone(pigment(0.43).eumelaninShare)(pigment(0.43)).regions.lip!.rgb.forEach((value: number, k: number): void =>
    assert.ok(nclose(lower[k]!, value, 1e-6) && nclose(upper[k]!, value, 1e-6)));
  // The upper border lies exactly at its 8 mm height: half vermilion.
  for (let k: number = 0; k < 3; ++k) assert.ok(nclose(border[k]!, (base[k]! + upper[k]!) / 2, 1e-6));
  for (const outside of ["philtrum", "cheek", "back", "top"])
    assert.equal(drawn(paint, at[outside]!), undefined, outside);
  // Palmoplantar skin keeps a fifth of the melanin, so it is lighter.
  const palm: AutoMovieVector3Tuple = drawn(paint, at.palm!)!;
  for (const glabrous of ["left", "sole", "toe"]) assert.deepEqual(drawn(paint, at[glabrous]!), palm, glabrous);
  assert.ok(luminance(palm) > luminance(base));
  const wrist: number = luminance(drawn(paint, at.wrist!)!);
  assert.ok(wrist > luminance(base) && wrist < luminance(palm));
  // The side of the hand lies in the band where the back's colour passes into the palm's.
  const side: number = luminance(drawn(paint, at.border2!)!);
  assert.ok(side > luminance(base) && side < (luminance(base) + luminance(palm)) / 2);
});

test("a region without code of its own is one more row", (): void => {
  const { skin, at }: IFixture = fixture();
  const elbow = {
    name: "elbow", pigment: { melanin: 1.5, haemoglobin: 1.2 }, layer: 1, hides: false,
    weigh: (surface: IHumanSkinSurface): Float32Array => weighHumanSkinNear(surface, /^leftHand$/u, 0.1),
  };
  const table = [...HUMAN_SKIN_REGIONS, elbow];
  const plain: IHumanSkinPaint = prepareHumanSkinAppearance(skin)(pigment(0.2))!;
  const more: IHumanSkinPaint = prepareHumanSkinAppearance(skin, undefined, false, undefined, table)(pigment(0.2))!;
  // What lies far from it keeps its colour, and a nail hides it.
  for (const name of ["upper", "palm", "sole", "root"]) assert.deepEqual(drawn(more, at[name]!), drawn(plain, at[name]!), name);
  assert.ok(luminance(drawn(more, at.left!)!) < luminance(drawn(plain, at.left!)!));
  // The regions that need a face are named.
  assert.deepEqual(more.missing, ["flush", "tan", "shade"]);
});

test("a nail shows blood through its bed and none through its free edge", (): void => {
  const { skin, at }: IFixture = fixture();
  const paint: IHumanSkinPaint = prepareHumanSkinAppearance(skin)(pigment(0.2))!;
  const bed: AutoMovieVector3Tuple = drawn(paint, at.bed!)!;
  const free: AutoMovieVector3Tuple = drawn(paint, at.free!)!;
  assert.deepEqual(drawn(paint, at.root!), bed);
  const palm: AutoMovieVector3Tuple = drawn(paint, at.palm!)!;
  assert.ok(redness(bed) > redness(palm) && redness(free) < redness(palm));
  assert.ok(luminance(free) > luminance(bed) && luminance(bed) > luminance(paint.base!));
});

test("a named border ends the vermilion on its lines, whatever the lip heights", (): void => {
  const { skin, at }: IFixture = fixture();
  const owners: readonly string[] = skin.owners.map((name: string): string => name === "trunk" ? "lips" : name);
  // The upper line passes 12 mm up at the middle and the lower one 8 mm down.
  const vermilion: NonNullable<IHumanSkinAppearanceSkin["mouth"]["vermilion"]> = {
    upper: [[100, 0, -25], [100, 12, 0], [100, 0, 25]],
    lower: [[100, 0, -25], [100, -8, 0], [100, 0, 25]],
  };
  const paint: IHumanSkinPaint = prepareHumanSkinAppearance(
    { ...skin, owners, mouth: { upper: 1, lower: 1, vermilion } },
  )(pigment(0.2))!;
  const upper: AutoMovieVector3Tuple = drawn(paint, at.upper!)!;
  // The middle of the upper line itself takes half, above and below it none.
  const border: AutoMovieVector3Tuple = drawn(paint, at.border!)!;
  for (let k: number = 0; k < 3; ++k)
    assert.ok(nclose(border[k]!, (paint.base![k]! + upper[k]!) / 2, 1e-6));
  for (const outside of ["philtrum", "lower", "cheek"])
    assert.equal(drawn(paint, at[outside]!), undefined, outside);

  // An image over the skin colours the lips, so their vertices keep the skin.
  const imaged: IHumanSkinPaint = prepareHumanSkinAppearance(
    { ...skin, owners, mouth: { upper: 1, lower: 1, vermilion } }, undefined, true,
  )(pigment(0.2))!;
  for (const name of ["upper", "border"])
    assert.deepEqual(drawn(imaged, at[name]!) ?? [...imaged.base!], [...imaged.base!], name);
  assert.deepEqual(drawn(imaged, at.palm!), drawn(paint, at.palm!));
});

test("zero melanin ignores the eumelanin share across every output", (): void => {
  const { skin }: IFixture = fixture();
  const first: IHumanSkinPaint = prepareHumanSkinAppearance(skin)(pigment(0, "blue", 0))!;
  const second: IHumanSkinPaint = prepareHumanSkinAppearance(skin)(pigment(0, "blue", 1))!;
  assert.deepEqual(second.base, first.base);
  assert.deepEqual(second.factors, first.factors);
  assert.deepEqual(second.eyes, first.eyes);
  const profile: IHumanSkinAppearanceProfile = { regions: 0, tones: 0, irises: 0 };
  const read: ReturnType<typeof prepareHumanSkinAppearance> = prepareHumanSkinAppearance(skin, profile);
  const input: IAutoMovieHumanPigmentation = pigment(0, "blue", 0);
  const initial: IHumanSkinPaint = read(input)!;
  input.eumelaninShare = 1;
  const next: IHumanSkinPaint = read(input)!;
  assert.deepEqual(profile, { regions: 1, tones: 1, irises: 1 });
  assert.equal(next, initial);
  input.melanin = 0.2;
  const dark: IHumanSkinPaint = read(input)!;
  input.eumelaninShare = 0;
  const changed: IHumanSkinPaint = read(input)!;
  assert.notDeepEqual(changed.base, dark.base);
  input.haemoglobin = 0.04;
  const flushed: IHumanSkinPaint = read(input)!;
  assert.notDeepEqual(flushed.base, changed.base);
  assert.deepEqual(profile, { regions: 1, tones: 4, irises: 1 });
  const independent: IHumanSkinPaint = prepareHumanSkinAppearance(skin)(input)!;
  assert.notEqual(independent.factors.buffer, flushed.factors.buffer);
  assert.notEqual(independent.eyes[0]!.factors.buffer, flushed.eyes[0]!.factors.buffer);
  assert.deepEqual(independent, flushed);
});

test("skin synthesis reads each authored field once per edit", (): void => {
  const read: ReturnType<typeof prepareHumanSkinAppearance> = prepareHumanSkinAppearance(fixture().skin);
  let reads: number = 0;
  const input: IAutoMovieHumanPigmentation = {
    get melanin(): number { ++reads; return 0.11; },
    get eumelaninShare(): number { ++reads; return 0.7; },
    get haemoglobin(): number { ++reads; return 0.012; },
    get iris(): AutoMovieHumanIrisColor { ++reads; return "brown"; },
  };
  for (const value of [0, 1]) {
    reads = 0;
    read(input, { get oiliness(): number { ++reads; return value; } });
    assert.equal(reads, 5);
  }
});

test("iris, oil and pigment edits recompute only their own output", (): void => {
  const profile: IHumanSkinAppearanceProfile = { regions: 0, tones: 0, irises: 0 };
  const read: ReturnType<typeof prepareHumanSkinAppearance> = prepareHumanSkinAppearance(fixture().skin, profile);
  const first: IHumanSkinPaint = read(pigment(0.11), { oiliness: 0.25 })!;
  assert.equal(read(pigment(0.11), { oiliness: 0.25 }), first);
  const hazel: IHumanSkinPaint = read(pigment(0.11, "hazel"), { oiliness: 0.25 })!;
  assert.equal(hazel.base, first.base);
  assert.equal(hazel.vertices, first.vertices);
  assert.equal(hazel.factors, first.factors);
  assert.notDeepEqual(hazel.eyes[0]!.factors, first.eyes[0]!.factors);
  const oily: IHumanSkinPaint = read(pigment(0.11, "hazel"), { oiliness: 0.9 })!;
  assert.equal(oily.factors, hazel.factors);
  assert.equal(oily.eyes, hazel.eyes);
  assert.equal(oily.specularIntensity, 0.9);
  const darker: IHumanSkinPaint = read(pigment(0.3, "hazel"), { oiliness: 0.9 })!;
  assert.equal(darker.eyes, hazel.eyes);
  assert.equal(darker.vertices, hazel.vertices);
  assert.deepEqual(profile, { regions: 1, tones: 2, irises: 2 });
});

test("interleaved identities never return a stale result", (): void => {
  const read: ReturnType<typeof prepareHumanSkinAppearance> = prepareHumanSkinAppearance(fixture().skin);
  const a: IHumanSkinPaint = read(pigment(0.05, "gray"))!;
  const b: IHumanSkinPaint = read(pigment(0.4, "darkBrown"))!;
  const again: IHumanSkinPaint = read(pigment(0.05, "gray"))!;
  assert.notDeepEqual(b.base, a.base);
  assert.deepEqual(again.base, a.base);
  assert.deepEqual(again.factors, a.factors);
  assert.deepEqual(again.eyes, a.eyes);
});

test("a replaced generation is refused", (): void => {
  const { skin }: IFixture = fixture();
  const read: ReturnType<typeof prepareHumanSkinAppearance> = prepareHumanSkinAppearance(skin);
  const replaced: { revision: string } = skin as { revision: string };
  replaced.revision = "next";
  assert.throws((): unknown => read(pigment(0.1)), /Stale skin appearance generation/u);
});

test("Separate eye optics from cover tone and flush preparation", (): void => {
  for (const count of [16, 32]) {
    const { skin } = fixture();
    const right = skin.eyeMeshes[0]!;
    let vertices: number = 0;
    let optics: number = 0;
    const pair: IHumanSkinAppearanceSkin = {
      ...skin,
      eyeMeshes: [
        { ...right, mesh: { ...right.mesh, get positions() { ++vertices; return right.mesh.positions; } } },
        { ...right, bone: "leftEye", name: "mirror" },
      ],
    };
    const profile: IHumanSkinAppearanceProfile = { regions: 0, tones: 0, irises: 0 };
    const read = prepareHumanSkinAppearance(pair, profile);
    const input: IAutoMovieHumanPigmentation = {
      ...pigment(0.1),
      get iris(): AutoMovieHumanIrisColor { ++optics; return "brown"; },
    };
    const start = read(input, { seed: 1, oiliness: 0.2 })!;
    assert.ok(vertices > 0 && optics > 0);
    const change = { melanin: { scale: 0, add: 0 }, haemoglobin: { scale: 1, add: 0 } };
    optics = 0;
    for (let i: number = 0; i < count; ++i)
      assert.deepEqual(read(input, { seed: 2, oiliness: 0.2 }, change)!.eyes, []);
    const covers: number = optics;
    read(input, { seed: 1, oiliness: 0.2 });
    vertices = 0;
    for (let i: number = 0; i < count; ++i) {
      const edit: IAutoMovieHumanPigmentation = { ...input, eyes: { left: { seed: i, iris: "green" } } };
      const finish = { seed: 1, oiliness: 0.2, flush: i / count, eyeShade: 1 - i / count };
      const now = read(edit, finish)!;
      const clean = prepareHumanSkinAppearance({ ...pair, eyeMeshes: [right, pair.eyeMeshes[1]!] })(edit, finish)!;
      assert.deepEqual(now.eyes, clean.eyes);
      assert.deepEqual(now.factors, clean.factors);
      assert.equal(now.clipped, clean.clipped);
      assert.equal(read(edit, finish), now);
    }
    const undo = read(input, { seed: 1, oiliness: 0.2 })!;
    assert.deepEqual(undo, start);
    assert.deepEqual([covers, vertices, profile.tones], [0, 0, 1]);
    assert.equal(undo.eyes[0], start.eyes[0]);
    assert.notDeepEqual(read(input, { seed: 3, oiliness: 0.2 })!.eyes, start.eyes);
    Object.assign(pair, { revision: "replaced" });
    assert.throws(() => read(input), /Stale/u);
  }
});

test("Keep crease shading responsive to pose without repainting pigment", (): void => {
  for (const count of [16, 32]) {
    const { skin } = fixture();
    const profile: IHumanSkinAppearanceProfile = { regions: 0, tones: 0, irises: 0 };
    const read = prepareHumanSkinAppearance(skin, profile);
    const paint = read(pigment(0.1))!;
    const phase: number = 0.145;
    const prepared = {
      owners: ["eyelid.right"],
      coordinates: Float64Array.of(0, 35.5 / 47, 2 * Math.PI * phase),
      stationSpans: Float64Array.of(0, 47),
    };
    const lids = { prepared, color: paint.base!, lipRatio: null };
    const mesh = { positions: [0, 0, 0], normals: null, uvs: null, indices: null, skin: null };
    const tone = layHumanSkinTone(mesh, paint.base!, undefined, lids);
    // Only lash pigment follows the skin. At mid-lid the corner fade is one.
    const offset: number = (phase - 0.035) / (1.15 * 0.035);
    const lash: number = 1 - 0.34 * AutoMovieGeometryMath.exp(-offset * offset);
    assert.deepEqual(tone.factors, new Float32Array(3).fill(lash));
    // A folded upper lid overhangs the sample by rise at unit distance.
    // Blinking unfolds it. One horizon is clear throughout.
    const visibility = (rise: number): number =>
      AutoMovieGeometryFilmShading.autoMovieSliceVisibility(0, 1, -Math.PI / 2, AutoMovieGeometryMath.atan2(1, rise));
    for (let i: number = 1; i <= count; ++i) {
      const rise: number = i / count;
      assert.ok(nclose(visibility(rise), (1 + 1 / (1 + rise * rise)) / 2, 1e-12));
      assert.ok(visibility(rise) < visibility(0));
      assert.equal(read(pigment(0.1)), paint);
      assert.deepEqual(layHumanSkinTone(mesh, paint.base!, undefined, lids), tone);
    }
    assert.equal(profile.tones, 1);
  }
});
