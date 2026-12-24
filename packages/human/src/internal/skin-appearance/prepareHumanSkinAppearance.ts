import type {
  AutoMovieHumanIrisColor,
  IAutoMovieHumanEyeGlobe,
  IAutoMovieHumanPigmentation,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanSkinAppearance,
  IAutoMovieMaterial,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanSkinPigmentChange } from "../skin-marks/IHumanSkinPigmentChange";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import { HUMAN_FACE_GLOSS } from "./HUMAN_FACE_GLOSS";
import { HUMAN_IRIS_PALETTE } from "./HUMAN_IRIS_PALETTE";
import type { IHumanIrisPaint } from "./IHumanIrisPaint";
import type { IHumanIrisPalette } from "./IHumanIrisPalette";
import type { IHumanSkinAppearanceProfile } from "./IHumanSkinAppearanceProfile";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinMask } from "./IHumanSkinMask";
import type { IHumanSkinPaint } from "./IHumanSkinPaint";
import type { IHumanSkinReflectance } from "./IHumanSkinReflectance";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";
import type { IHumanSkinTone } from "./IHumanSkinTone";
import { paintHumanIris } from "./paintHumanIris";
import { prepareHumanSkinRegions } from "./prepareHumanSkinRegions";
import { prepareHumanSkinTone } from "./prepareHumanSkinTone";

/**
 * Resolve admitted pigmentation and skin finish on one immutable prepared
 * generation without changing it.
 *
 * Omitting both groups returns undefined, the prepared appearance. Each
 * omitted group keeps its prepared default: pigmentation keeps the base
 * colour, factors and globes, and finish keeps the roughness. Pigment is
 * never inferred.
 *
 * The material base becomes the ordinary skin albedo. Listed vertices carry
 * factors over it: the weights of each region blend toward its albedo times the
 * prepared factor. The oral lining keeps its prepared drawn colour, the
 * prepared base times its prepared tint, so a darker base cannot darken the
 * mouth twice. Next to the rim it blends from the lip's colour, so parted lips
 * of any pigment show no pale line. Both globes take one iris category.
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
 * The flush and the shade under the eyes blend toward their colours by their
 * weight times twice the authored share, so half keeps the usual face.
 *
 * Regions are located once per generation and seed. Pigment, oil and iris edits
 * recompute only their own output. The reader retains the last result.
 *
 * @param imaged Whether an image over the skin colours the vermilion and the
 *   beds of the nails (`bakeHumanSkinMarks`). The vertices then keep the skin
 *   under the lips and the light free edge all over a nail.
 * @param globe Eyeball of the person. Without it the mean of adults holds.
 * @throws RangeError for a value outside the admitted contracts.
 * @throws Error when the generation behind the reader has been replaced.
 */
export function prepareHumanSkinAppearance(
  skin: IHumanSkinAppearanceSkin,
  profile?: IHumanSkinAppearanceProfile,
  imaged: boolean = false,
  globe?: IAutoMovieHumanEyeGlobe.IDimensions,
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
  let pigment: Parameters<typeof prepareHumanSkinTone>[0] | undefined;
  let tone: IHumanSkinTone | undefined;
  let factors: Float32Array = EMPTY_FACTORS;
  let iris: AutoMovieHumanIrisColor | undefined;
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
    let oil: number | null = null;
    if (appearance !== undefined) {
      const oiliness: number = appearance.oiliness;
      if (oiliness < 0 || oiliness > 1)
        throw new RangeError("Skin oiliness outside the appearance contract");
      oil = oiliness;
    }
    if (pigmentation === undefined) {
      if (last?.base === null && last.specularIntensity === oil) return last;
      last = {
        bodyMesh, base: null, ...finish(oil), vertices: EMPTY_VERTICES,
        factors: EMPTY_FACTORS, eyes: [], clipped: 0,
      };
      return last;
    }
    const { melanin, eumelaninShare, haemoglobin, iris: color }: IAutoMovieHumanPigmentation = pigmentation;
    if (melanin < 0 || melanin > 0.5)
      throw new RangeError("Melanin outside the pigmentation contract");
    if (eumelaninShare < 0 || eumelaninShare > 1)
      throw new RangeError("Eumelanin share outside the pigmentation contract");
    const validHaemoglobin: boolean = haemoglobin >= 0.001 &&
      haemoglobin <= 0.32;
    if (!validHaemoglobin)
      throw new RangeError("Haemoglobin outside the pigmentation contract");
    if (!Object.prototype.hasOwnProperty.call(HUMAN_IRIS_PALETTE, color))
      throw new RangeError("Iris colour outside the pigmentation contract");
    const pattern: number = appearance?.seed ?? 0;
    const redness: number = appearance?.flush ?? USUAL;
    const darkness: number = appearance?.eyeShade ?? USUAL;
    const validComplexion: boolean = redness >= 0 &&
      redness <= 1 &&
      darkness >= 0 &&
      darkness <= 1;
    if (!validComplexion)
      throw new RangeError("Skin flush or eye shade outside the appearance contract");
    if (rows !== undefined && pattern !== seed) {
      rows = undefined;
      tone = undefined;
    }
    const scales: Parameters<typeof paintRows>[2] = {
      flush: redness / USUAL,
      shade: darkness / USUAL,
    };
    if (change !== undefined) {
      rows ??= prepareRows(skin, profile, imaged, pattern);
      seed = pattern;
      const covered: IHumanSkinTone = prepareHumanSkinTone(
        { melanin, eumelaninShare, haemoglobin },
        change,
      );
      return {
        bodyMesh,
        base: covered.skin.rgb,
        ...finish(oil),
        vertices: rows.vertices,
        factors: paintRows(rows, covered, scales),
        eyes: [],
        clipped: clip(covered),
      };
    }
    // The spectrum multiplies both melanin species by the total fraction.
    if (tone === undefined || pigment === undefined || pigment.melanin !== melanin ||
        (melanin !== 0 &&
          pigment.eumelaninShare !== eumelaninShare) || pigment.haemoglobin !== haemoglobin ||
        flush !== redness || shade !== darkness) {
      rows ??= prepareRows(skin, profile, imaged, pattern);
      const input: Parameters<typeof prepareHumanSkinTone>[0] = {
        melanin,
        eumelaninShare,
        haemoglobin,
      };
      const next: IHumanSkinTone = prepareHumanSkinTone(input);
      factors = paintRows(rows, next, scales);
      seed = pattern;
      flush = redness;
      shade = darkness;
      tone = next;
      pigment = input;
      if (profile) ++profile.tones;
    }
    if (iris !== color) {
      const palette: IHumanIrisPalette = HUMAN_IRIS_PALETTE[color];
      eyes = skin.eyeMeshes.map((
        eye: IAutoMovieHumanPreparedSkinEye,
      ): IHumanIrisPaint => ({
        name: eye.name,
        factors: paintHumanIris(readPreparedMeshBuffers(eye.mesh)?.positions ?? eye.mesh.positions, palette, globe),
      }));
      iris = color;
      if (profile) ++profile.irises;
    }
    if (last?.base === tone.skin.rgb && last.factors === factors &&
        last.eyes === eyes && last.specularIntensity === oil)
      return last;
    last = {
      bodyMesh,
      base: tone.skin.rgb,
      ...finish(oil),
      vertices: rows!.vertices,
      factors,
      eyes,
      clipped: clip(tone),
    };
    return last;
  };
}

/** Largest gamut clip of any region. */
function clip(tone: IHumanSkinTone): number {
  return Math.max(
    tone.skin.clipped,
    ...TONES.map((name: (typeof TONES)[number]): number => tone[name].clipped),
  );
}

/** Flush and eye shade of an omitted share. */
const USUAL: number = 0.5;

/** Regions that blend toward a tone of their own. */
const TONES: readonly ["lip", "palm", "flush", "tan", "shade", "nail", "edge"] =
  ["lip", "palm", "flush", "tan", "shade", "nail", "edge"];

/** Union of the regional vertices with their fixed weights and lining colour. */
interface IRows {
  readonly vertices: Uint32Array;
  /** Weight per row of each entry of `TONES`. */
  readonly weights: readonly Float32Array[];
  /** Prepared factor per row, three channels. */
  readonly prepared: Float32Array;
  /** One for oral lining rows, zero otherwise. */
  readonly isLining: Uint8Array;
  /** Prepared drawn lining colour per row, three channels, valid when `isLining[row] === 1`. */
  readonly lining: Float32Array;
  /** Share of the lip's colour per lining row. */
  readonly wet: Float32Array;
  /** Whether an image colours the lips, so that their vertices keep the skin under it. */
  readonly imaged: boolean;
}

/** Perceptual roughness of the skin of the cheek. */
const ROUGHNESS: number = Math.sqrt(HUMAN_FACE_GLOSS.cheek.width);

/** Donner and Jensen's index of refraction of the skin surface. */
const IOR: number = 1.4;

/** Surface response of one oiliness, or the prepared one. */
function finish(
  oil: number | null,
): Pick<IHumanSkinPaint, "roughness" | "specularIntensity" | "ior"> {
  return oil === null
    ? { roughness: null, specularIntensity: null, ior: null }
    : { roughness: ROUGHNESS, specularIntensity: oil, ior: IOR };
}

const EMPTY_VERTICES: Uint32Array = new Uint32Array(0);

const EMPTY_FACTORS: Float32Array = new Float32Array(0);

function prepareRows(
  skin: IHumanSkinAppearanceSkin,
  profile: IHumanSkinAppearanceProfile | undefined,
  imaged: boolean,
  seed: number,
): IRows {
  const regions: IHumanSkinRegions = prepareHumanSkinRegions(skin, seed);
  if (profile) ++profile.regions;
  const material: IAutoMovieMaterial | undefined = skin.model.materials.find(
    (entry: IAutoMovieMaterial): boolean => entry.id === "human.skin",
  );
  if (material === undefined)
    throw new Error("Missing the prepared skin material.");
  const prepared: ArrayLike<number> | undefined =
    readPreparedMeshBuffers(skin.bodyMesh)?.colors ?? skin.bodyMesh.colors;
  const count: number = skin.coordinates.length / 3;
  const flags: Uint8Array = new Uint8Array(count);
  const inLining: Uint8Array = new Uint8Array(count);
  for (let i: number = 0; i < regions.lining.length; ++i) {
    const v: number = regions.lining[i]!;
    flags[v] = 1;
    inLining[v] = 1;
  }
  const [lip, palm, flush, tan, shade, nail, edge]: Float32Array[] = TONES.map((
    name: (typeof TONES)[number],
  ): Float32Array => {
    const { vertices, weights }: IHumanSkinMask = regions[name];
    const dense: Float32Array = new Float32Array(count);
    for (let i: number = 0; i < vertices.length; ++i) {
      flags[vertices[i]!] = 1;
      dense[vertices[i]!] = weights[i]!;
    }
    return dense;
  });
  const wet: Float32Array = new Float32Array(count);
  for (let i: number = 0; i < regions.wet.vertices.length; ++i)
    wet[regions.wet.vertices[i]!] = regions.wet.weights[i]!;
  for (let v: number = 0; v < count; ++v) {
    // The vermilion has its own colour, and a nail covers the skin under it.
    const bare: number = 1 - nail![v]! - edge![v]!;
    const skinned: number = (1 - lip![v]!) * bare;
    flush![v] = flush![v]! * skinned;
    tan![v] = tan![v]! * skinned * (1 - palm![v]!);
    shade![v] = shade![v]! * skinned;
    palm![v] = palm![v]! * bare;
  }
  if (imaged) {
    lip!.fill(0);
    for (let v: number = 0; v < count; ++v) edge![v] = edge![v]! + nail![v]!;
    nail!.fill(0);
  }
  const dense: readonly Float32Array[] = [
    lip!,
    palm!,
    flush!,
    tan!,
    shade!,
    nail!,
    edge!,
  ];
  const vertices: number[] = [];
  for (let v: number = 0; v < count; ++v) if (flags[v] === 1) vertices.push(v);
  const base0: number = material.baseColor.r;
  const base1: number = material.baseColor.g;
  const base2: number = material.baseColor.b;
  const rowCount: number = vertices.length;
  const rows: IRows = {
    vertices: Uint32Array.from(vertices),
    weights: dense.map((weights: Float32Array): Float32Array =>
      Float32Array.from(vertices, (v: number): number => weights[v]!),
    ),
    prepared: new Float32Array(3 * rowCount),
    isLining: new Uint8Array(rowCount),
    lining: new Float32Array(3 * rowCount),
    wet: Float32Array.from(vertices, (v: number): number => wet[v]!),
    imaged,
  };
  for (let row: number = 0; row < rowCount; ++row) {
    const v: number = vertices[row]!;
    const liningVertex: boolean = inLining[v] === 1;
    rows.isLining[row] = liningVertex ? 1 : 0;
    const dst: number = 3 * row;
    const f0: number = prepared === undefined ? 1 : prepared[3 * v]!;
    const f1: number = prepared === undefined ? 1 : prepared[3 * v + 1]!;
    const f2: number = prepared === undefined ? 1 : prepared[3 * v + 2]!;
    rows.prepared[dst] = f0;
    rows.prepared[dst + 1] = f1;
    rows.prepared[dst + 2] = f2;
    if (liningVertex) {
      rows.lining[dst] = base0 * f0;
      rows.lining[dst + 1] = base1 * f1;
      rows.lining[dst + 2] = base2 * f2;
    }
  }
  return rows;
}

function paintRows(
  rows: IRows,
  tone: IHumanSkinTone,
  scales: Readonly<Partial<Record<(typeof TONES)[number], number>>>,
): Float32Array {
  const skin: readonly [number, number, number] = tone.skin.rgb;
  if (skin[0] <= 0 || skin[1] <= 0 || skin[2] <= 0)
    throw new RangeError("Skin albedo must be positive to carry regional factors");
  const inv0: number = 1 / skin[0];
  const inv1: number = 1 / skin[1];
  const inv2: number = 1 / skin[2];
  // Departure of each region's colour from the ordinary skin, three channels.
  const deltas: readonly number[] = TONES.flatMap((
    name: (typeof TONES)[number],
  ): number[] => {
    const { rgb }: IHumanSkinReflectance = tone[name];
    const scale: number = scales[name] ?? 1;
    return [scale * (rgb[0] * inv0 - 1), scale * (rgb[1] * inv1 - 1), scale * (rgb[2] * inv2 - 1)];
  });
  const prepared: Float32Array = rows.prepared;
  const lining: Float32Array = rows.lining;
  const isLining: Uint8Array = rows.isLining;
  const weights: readonly Float32Array[] = rows.weights;
  const rowCount: number = rows.vertices.length;
  const factors: Float32Array = new Float32Array(prepared.length);
  for (let row: number = 0, dst: number = 0; row < rowCount; ++row, dst += 3) {
    if (isLining[row] === 1) {
      // The lips are the first of `TONES`.
      const share: number = rows.wet[row]!;
      const dry: number = 1 - share;
      factors[dst] =
        dry * lining[dst]! * inv0 + share * (rows.imaged ? 1 : 1 + deltas[0]!);
      factors[dst +
        1] =
        dry * lining[dst +
        1]! * inv1 + share * (rows.imaged ? 1 : 1 + deltas[1]!);
      factors[dst +
        2] =
        dry * lining[dst +
        2]! * inv2 + share * (rows.imaged ? 1 : 1 + deltas[2]!);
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
