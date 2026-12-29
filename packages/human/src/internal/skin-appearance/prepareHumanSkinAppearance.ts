import type {
  IAutoMovieColor,
  IAutoMovieHumanPair,
  IAutoMovieHumanPigmentation,
  IAutoMovieHumanSkinAppearance,
  IAutoMovieMesh,
} from "@automovie/interface";

import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import type { IHumanSkinPigmentChange } from "../skin-marks/IHumanSkinPigmentChange";
import { HUMAN_FACE_GLOSS } from "./HUMAN_FACE_GLOSS";
import { HUMAN_MOUTH_MATERIALS } from "./HUMAN_MOUTH_MATERIALS";
import { HUMAN_SKIN_REGIONS } from "./HUMAN_SKIN_REGIONS";
import { HUMAN_SKIN_SURFACE } from "./HUMAN_SKIN_SURFACE";
import type { HumanSkinPigments } from "./HumanSkinPigments";
import type { IHumanEyeGlobe } from "./IHumanEyeGlobe";
import type { IHumanEyeLook } from "./IHumanEyeLook";
import type { IHumanIrisPaint } from "./IHumanIrisPaint";
import type { IHumanSkinAppearanceProfile } from "./IHumanSkinAppearanceProfile";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinPaint } from "./IHumanSkinPaint";
import type { IHumanSkinReflectance } from "./IHumanSkinReflectance";
import type { IHumanSkinRegion } from "./IHumanSkinRegion";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";
import type { IHumanSkinTone } from "./IHumanSkinTone";
import { deriveHumanSeed } from "./deriveHumanSeed";
import { paintHumanIris } from "./paintHumanIris";
import { prepareHumanSkinTone } from "./prepareHumanSkinTone";
import { resolveHumanEye } from "./resolveHumanEye";
import { spreadHumanSkinMask } from "./spreadHumanSkinMask";
import { weighHumanSkinRegions } from "./weighHumanSkinRegions";

/**
 * Resolve pigmentation and skin finish on one immutable prepared generation without
 * changing it. Both come as `settleHumanSkinFinish` leaves them.
 *
 * Omitting both groups returns undefined, the prepared appearance. Each
 * omitted group keeps its prepared default: pigmentation keeps the base
 * colour, factors and globes, and finish keeps the roughness. Pigment is
 * never inferred.
 *
 * The material base becomes the ordinary skin albedo. Listed vertices carry
 * factors over it: the weights of each region blend toward its albedo times the
 * prepared factor. The oral lining has the colour of its own material,
 * `human.mucosa`, whatever the pigment. Next to the rim it blends from the lip's
 * colour, so parted lips of any pigment show no pale line. Each globe takes the
 * colour of its own iris.
 *
 * A third argument gives the same skin as one mark would leave it that covered
 * all of it. That result has no globes and is not retained.
 *
 * Oil follows Donner and Jensen (2006, "A Spectral BSSRDF for Shading Human
 * Skin", Eurographics Symposium on Rendering): oiliness scales the surface
 * reflection of a rough dielectric of index 1.4. Its microfacets are as wide as
 * measured on the cheek (`HUMAN_FACE_GLOSS`), and an image over the skin gives
 * the other regions theirs. It never changes diffuse colour.
 *
 * A region with a control blends toward its colour by its weight times twice the authored
 * share, so half keeps the usual face.
 *
 * Regions are located once per generation and seed. Pigment, oil and iris edits
 * recompute only their own output. The reader retains the last result.
 *
 * @param imaged Whether an image over the skin colours the vermilion and the
 *   beds of the nails (`bakeHumanSkinMarks`). The vertices then keep the skin
 *   under the lips and the light free edge all over a nail.
 * @param globe Eyeballs of the person. Without them the mean of adults holds.
 * @param table Regions that depart from the ordinary colour.
 * @throws Error when the generation behind the reader has been replaced.
 */
export function prepareHumanSkinAppearance(
  skin: IHumanSkinAppearanceSkin,
  profile?: IHumanSkinAppearanceProfile,
  imaged: boolean = false,
  globe?: IAutoMovieHumanPair<IHumanEyeGlobe.IDimensions>,
  table: readonly IHumanSkinRegion[] = HUMAN_SKIN_REGIONS,
  parts?: IHumanSkinRegions,
): (
  pigmentation?: IAutoMovieHumanPigmentation,
  appearance?: Pick<IAutoMovieHumanSkinAppearance, "oiliness" | "seed" | "flush" | "eyeShade">,
  change?: IHumanSkinPigmentChange,
) => IHumanSkinPaint | undefined {
  const revision: string = skin.revision;
  const bodyMesh: IAutoMovieMesh = skin.bodyMesh;
  let rows: IRows | undefined;
  let seed: number = 0;
  let flush: number = USUAL;
  let shade: number = USUAL;
  let pigment: HumanSkinPigments | undefined;
  let tone: IHumanSkinTone | undefined;
  let share: number | undefined;
  let evaluate: ReturnType<typeof prepareHumanSkinTone> | undefined;
  let factors: Float32Array = EMPTY_FACTORS;
  let irises: string[] = [];
  let eyes: readonly IHumanIrisPaint[] = [];
  let last: IHumanSkinPaint | undefined;
  return (
    pigmentation?: IAutoMovieHumanPigmentation,
    appearance?: Pick<IAutoMovieHumanSkinAppearance, "oiliness" | "seed" | "flush" | "eyeShade">,
    change?: IHumanSkinPigmentChange,
  ): IHumanSkinPaint | undefined => {
    if (skin.revision !== revision || skin.bodyMesh !== bodyMesh)
      throw new Error("Stale skin appearance generation");
    if (pigmentation === undefined && appearance === undefined)
      return undefined;
    const oil: number | null = appearance === undefined
      ? null
      : appearance.oiliness;
    if (pigmentation === undefined) {
      if (last?.base === null && last.specularIntensity === oil) return last;
      last = {
        bodyMesh, base: null, ...finish(oil), vertices: EMPTY_VERTICES,
        factors: EMPTY_FACTORS, eyes: [], clipped: 0, missing: [],
      };
      return last;
    }
    const {
      melanin, eumelaninShare, haemoglobin, epidermisMm, oxygenation,
    }: IAutoMovieHumanPigmentation = pigmentation;
    const input: HumanSkinPigments = {
      melanin,
      eumelaninShare,
      haemoglobin,
      ...(epidermisMm === undefined ? {} : { epidermisMm }),
      ...(oxygenation === undefined ? {} : { oxygenation }),
    };
    if (evaluate === undefined || share !== eumelaninShare) {
      evaluate = prepareHumanSkinTone(eumelaninShare, table);
      share = eumelaninShare;
    }
    const pattern: number = appearance?.seed ?? deriveHumanSeed(revision);
    const redness: number = appearance?.flush ?? USUAL;
    const darkness: number = appearance?.eyeShade ?? USUAL;
    if (rows !== undefined && pattern !== seed) {
      rows = undefined;
      factors = EMPTY_FACTORS;
    }
    const scales = (): readonly number[] => table.map(
      ({ control }: IHumanSkinRegion): number =>
        control === undefined
          ? 1
          : { flush: redness, eyeShade: darkness }[control] / USUAL,
    );
    if (change !== undefined) {
      rows ??= prepareRows(skin, profile, imaged, pattern, table, parts);
      seed = pattern;
      const covered: IHumanSkinTone = evaluate(input, change);
      return {
        bodyMesh,
        base: covered.skin.rgb,
        ...finish(oil),
        vertices: rows.vertices,
        factors: paintRows(rows, covered, scales()),
        eyes: [],
        clipped: clip(covered),
        missing: rows.missing,
      };
    }
    // The spectrum multiplies both melanin species by the total fraction.
    if (tone === undefined || pigment === undefined || pigment.melanin !== melanin ||
        (melanin !== 0 &&
          pigment.eumelaninShare !== eumelaninShare) || pigment.haemoglobin !== haemoglobin ||
        pigment.epidermisMm !== epidermisMm || pigment.oxygenation !== oxygenation) {
      tone = evaluate(input);
      pigment = input;
      factors = EMPTY_FACTORS;
      if (profile) ++profile.tones;
    }
    if (factors === EMPTY_FACTORS || flush !== redness || shade !== darkness) {
      rows ??= prepareRows(skin, profile, imaged, pattern, table, parts);
      factors = paintRows(rows, tone, scales());
      seed = pattern;
      flush = redness;
      shade = darkness;
    }
    if (skin.eyeMeshes.length > 0) {
      const { iris, eyes: authored } = pigmentation;
      const eyeInput = { iris, ...(authored && { eyes: authored }) };
      let changed: IHumanIrisPaint[] | undefined;
      let keys: string[] | undefined;
      for (let i: number = 0; i < skin.eyeMeshes.length; ++i) {
        const eye = skin.eyeMeshes[i]!;
        const side: "left" | "right" = HUMAN_JOINT_TABLE.get(eye.bone)?.side ?? "right";
        const look: IHumanEyeLook = resolveHumanEye(eyeInput, side, pattern);
        const key: string = JSON.stringify(look);
        if (irises[i] === key) continue;
        changed ??= eyes.slice();
        changed[i] = { name: eye.name, factors: paintHumanIris(eye.mesh.positions, look, globe?.[side]) };
        keys ??= irises.slice();
        keys[i] = key;
      }
      if (changed && keys) {
        eyes = changed;
        irises = keys;
        if (profile) ++profile.irises;
      }
    }
    if (last?.base === tone.skin.rgb && last.factors === factors &&
        last.eyes === eyes && last.specularIntensity === oil)
      return last;
    last = {
      bodyMesh,
      base: tone.skin.rgb,
      tone,
      ...finish(oil),
      vertices: rows!.vertices,
      factors,
      eyes,
      clipped: clip(tone),
      missing: rows!.missing,
    };
    return last;
  };
}

/** Largest gamut clip of any region. */
function clip(tone: IHumanSkinTone): number {
  return Math.max(
    tone.skin.clipped,
    ...Object.values(tone.regions).map((
      { clipped }: IHumanSkinReflectance,
    ): number => clipped),
  );
}

/** Flush and eye shade of an omitted share. */
const USUAL: number = 0.5;

/** Union of the regional vertices with their fixed weights and lining colour. */
interface IRows {
  readonly vertices: Uint32Array;
  /** The regions in the order of their weights. */
  readonly table: readonly IHumanSkinRegion[];
  /** Weight per row of each region. */
  readonly weights: readonly Float32Array[];
  /** Regions without landmarks, by name. */
  readonly missing: readonly string[];
  /** Prepared factor per row, three channels. */
  readonly prepared: Float32Array;
  /** One for oral lining rows, zero otherwise. */
  readonly isLining: Uint8Array;
  /** Colour of the lining, linear RGB. */
  readonly lining: readonly [number, number, number];
  /** Share of the lip's colour per lining row. */
  readonly wet: Float32Array;
  /** Whether an image colours the lips, so that their vertices keep the skin under it. */
  readonly imaged: boolean;
}

/** Perceptual roughness of the skin of the cheek. */
const ROUGHNESS: number = Math.sqrt(HUMAN_FACE_GLOSS.cheek.width);

/** Surface response of one oiliness, or the prepared one. */
function finish(
  oil: number | null,
): Pick<IHumanSkinPaint, "roughness" | "specularIntensity" | "ior"> {
  return oil === null
    ? { roughness: null, specularIntensity: null, ior: null }
    : {
        roughness: ROUGHNESS,
        specularIntensity: oil,
        ior: HUMAN_SKIN_SURFACE.index,
      };
}

const EMPTY_VERTICES: Uint32Array = new Uint32Array(0);

const EMPTY_FACTORS: Float32Array = new Float32Array(0);

function prepareRows(
  skin: IHumanSkinAppearanceSkin,
  profile: IHumanSkinAppearanceProfile | undefined,
  imaged: boolean,
  seed: number,
  table: readonly IHumanSkinRegion[],
  regions?: IHumanSkinRegions,
): IRows {
  const { parts, weights: dense, missing }: ReturnType<typeof weighHumanSkinRegions> =
    weighHumanSkinRegions(skin, table, seed, imaged, regions);
  if (profile) ++profile.regions;
  const { r, g, b }: IAutoMovieColor = [...skin.model.materials, ...HUMAN_MOUTH_MATERIALS]
    .find(({ id }): boolean => id === "human.mucosa")!.baseColor;
  const prepared: ArrayLike<number> | undefined =
    skin.bodyMesh.colors;
  const count: number = skin.coordinates.length / 3;
  const flags: Uint8Array = new Uint8Array(count);
  const inLining: Uint8Array = new Uint8Array(count);
  for (const v of parts.lining) {
    flags[v] = 1;
    inLining[v] = 1;
  }
  for (const weights of dense)
    for (let v: number = 0; v < count; ++v) if (weights[v] !== 0) flags[v] = 1;
  const wet: Float32Array = spreadHumanSkinMask(parts.wet, count);
  const vertices: number[] = [];
  for (let v: number = 0; v < count; ++v) if (flags[v] === 1) vertices.push(v);
  const rowCount: number = vertices.length;
  const rows: IRows = {
    table,
    missing,
    vertices: Uint32Array.from(vertices),
    weights: dense.map((weights: Float32Array): Float32Array =>
      Float32Array.from(vertices, (v: number): number => weights[v]!),
    ),
    prepared: new Float32Array(3 * rowCount),
    isLining: new Uint8Array(rowCount),
    lining: [r, g, b],
    wet: Float32Array.from(vertices, (v: number): number => wet[v]!),
    imaged,
  };
  for (let row: number = 0; row < rowCount; ++row) {
    const v: number = vertices[row]!;
    rows.isLining[row] = inLining[v]!;
    for (let c: number = 0; c < 3; ++c)
      rows.prepared[3 * row +
        c] =
        prepared === undefined ? 1 : prepared[3 * v + c]!;
  }
  return rows;
}

function paintRows(
  rows: IRows,
  tone: IHumanSkinTone,
  scales: readonly number[],
): Float32Array {
  const skin: readonly [number, number, number] = tone.skin.rgb;
  if (skin[0] <= 0 || skin[1] <= 0 || skin[2] <= 0)
    throw new RangeError("Skin albedo must be positive to carry regional factors");
  const inv0: number = 1 / skin[0];
  const inv1: number = 1 / skin[1];
  const inv2: number = 1 / skin[2];
  // Departure of each region's colour from the ordinary skin, three channels.
  const deltas: readonly number[] = rows.table.flatMap((
    { name }: IHumanSkinRegion, region: number,
  ): number[] => {
    const { rgb }: IHumanSkinReflectance = tone.regions[name]!;
    const scale: number = scales[region]!;
    return [scale * (rgb[0] * inv0 - 1), scale * (rgb[1] * inv1 - 1), scale * (rgb[2] * inv2 - 1)];
  });
  // What the wet lip shows behind the rim. An image draws it itself.
  const lip: readonly [number, number, number] = rows.imaged
    ? skin
    : (tone.regions.lip?.rgb ?? skin);
  const prepared: Float32Array = rows.prepared;
  const lining: readonly [number, number, number] = rows.lining;
  const isLining: Uint8Array = rows.isLining;
  const weights: readonly Float32Array[] = rows.weights;
  const rowCount: number = rows.vertices.length;
  const factors: Float32Array = new Float32Array(prepared.length);
  for (let row: number = 0, dst: number = 0; row < rowCount; ++row, dst += 3) {
    if (isLining[row] === 1) {
      const share: number = rows.wet[row]!;
      factors[dst] = (1 - share) * lining[0] * inv0 + share * lip[0] * inv0;
      factors[dst + 1] = (1 - share) * lining[1] * inv1 + share * lip[1] * inv1;
      factors[dst + 2] = (1 - share) * lining[2] * inv2 + share * lip[2] * inv2;
    } else {
      for (let c: number = 0; c < 3; ++c) {
        let factor: number = 1;
        for (let region: number = 0; region < weights.length; ++region)
          factor += weights[region]![row]! * deltas[3 * region + c]!;
        factors[dst + c] = prepared[dst + c]! * factor;
      }
    }
  }
  return factors;
}
