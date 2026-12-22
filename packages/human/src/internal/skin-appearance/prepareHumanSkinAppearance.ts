import type {
  AutoMovieHumanIrisColor,
  IAutoMovieHumanPigmentation,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanSkinAppearance,
  IAutoMovieMaterial,
  IAutoMovieMesh,
} from "@automovie/interface";

import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import { HUMAN_IRIS_PALETTE } from "./HUMAN_IRIS_PALETTE";
import type { IHumanIrisPaint } from "./IHumanIrisPaint";
import type { IHumanIrisPalette } from "./IHumanIrisPalette";
import type { IHumanSkinAppearanceProfile } from "./IHumanSkinAppearanceProfile";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinPaint } from "./IHumanSkinPaint";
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
 * factors over it: the vermilion and glabrous weights blend toward their
 * regional albedo times the prepared factor. The oral lining keeps its
 * prepared drawn colour, the prepared base times its prepared tint, so a
 * darker base cannot darken the mouth twice. Both globes take one iris
 * category.
 *
 * Oil follows Donner and Jensen (2006, "A Spectral BSSRDF for Shading Human
 * Skin", Eurographics Symposium on Rendering): oiliness scales the surface
 * reflection of a rough dielectric of index 1.4, whose microfacet width stays
 * 0.35. It never changes diffuse colour.
 *
 * Regions are located once per generation. Pigment, oil and iris edits
 * recompute only their own output. The reader retains the last result.
 *
 * @throws RangeError for a value outside the admitted contracts.
 * @throws Error when the generation behind the reader has been replaced.
 */
export function prepareHumanSkinAppearance(
  skin: IHumanSkinAppearanceSkin,
  profile?: IHumanSkinAppearanceProfile,
): (
  pigmentation?: IAutoMovieHumanPigmentation,
  appearance?: Pick<IAutoMovieHumanSkinAppearance, "oiliness">,
) => IHumanSkinPaint | undefined {
  const revision: string = skin.revision;
  const bodyMesh: IAutoMovieMesh = skin.bodyMesh;
  let rows: IRows | undefined;
  let pigment: Parameters<typeof prepareHumanSkinTone>[0] | undefined;
  let tone: IHumanSkinTone | undefined;
  let factors: Float32Array = EMPTY_FACTORS;
  let iris: AutoMovieHumanIrisColor | undefined;
  let eyes: readonly IHumanIrisPaint[] = [];
  let last: IHumanSkinPaint | undefined;
  return (
    pigmentation?: IAutoMovieHumanPigmentation,
    appearance?: Pick<IAutoMovieHumanSkinAppearance, "oiliness">,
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
    const validHaemoglobin: boolean = haemoglobin >= 0.001 && haemoglobin <= 0.32;
    if (!validHaemoglobin)
      throw new RangeError("Haemoglobin outside the pigmentation contract");
    if (!Object.prototype.hasOwnProperty.call(HUMAN_IRIS_PALETTE, color))
      throw new RangeError("Iris colour outside the pigmentation contract");
    // The spectrum multiplies both melanin species by the total fraction.
    if (tone === undefined || pigment === undefined || pigment.melanin !== melanin ||
        (melanin !== 0 &&
          pigment.eumelaninShare !== eumelaninShare) || pigment.haemoglobin !== haemoglobin) {
      rows ??= prepareRows(skin, profile);
      const input: Parameters<typeof prepareHumanSkinTone>[0] = {
        melanin,
        eumelaninShare,
        haemoglobin,
      };
      const next: IHumanSkinTone = prepareHumanSkinTone(input);
      factors = paintRows(rows, next);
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
        factors: paintHumanIris(readPreparedMeshBuffers(eye.mesh)?.positions ?? eye.mesh.positions, palette),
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
      clipped: Math.max(tone.skin.clipped, tone.lip.clipped, tone.palm.clipped),
    };
    return last;
  };
}

/** Union of the regional vertices with their fixed weights and lining colour. */
interface IRows {
  readonly vertices: Uint32Array;
  readonly lip: Float32Array;
  readonly palm: Float32Array;
  /** Prepared factor per row, three channels. */
  readonly prepared: Float32Array;
  /** One for oral lining rows, zero otherwise. */
  readonly isLining: Uint8Array;
  /** Prepared drawn lining colour per row, three channels, valid when `isLining[row] === 1`. */
  readonly lining: Float32Array;
}

/** Perceptual roughness whose square is Donner and Jensen's microfacet width. */
const ROUGHNESS: number = Math.sqrt(0.35);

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
): IRows {
  const regions: IHumanSkinRegions = prepareHumanSkinRegions(skin);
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
  const lip: Float32Array = new Float32Array(count);
  const palm: Float32Array = new Float32Array(count);
  const inLining: Uint8Array = new Uint8Array(count);
  for (let i: number = 0; i < regions.lining.length; ++i) {
    const v: number = regions.lining[i]!;
    flags[v] = 1;
    inLining[v] = 1;
  }
  const lipVertices: Uint32Array = regions.lip.vertices;
  const lipWeights: Float32Array = regions.lip.weights;
  for (let i: number = 0; i < lipVertices.length; ++i) {
    const v: number = lipVertices[i]!;
    flags[v] = 1;
    lip[v] = lipWeights[i]!;
  }
  const palmVertices: Uint32Array = regions.palm.vertices;
  const palmWeights: Float32Array = regions.palm.weights;
  for (let i: number = 0; i < palmVertices.length; ++i) {
    const v: number = palmVertices[i]!;
    flags[v] = 1;
    palm[v] = palmWeights[i]!;
  }
  const vertices: number[] = [];
  for (let v: number = 0; v < count; ++v) if (flags[v] === 1) vertices.push(v);
  const base0: number = material.baseColor.r;
  const base1: number = material.baseColor.g;
  const base2: number = material.baseColor.b;
  const rowCount: number = vertices.length;
  const rows: IRows = {
    vertices: Uint32Array.from(vertices),
    lip: new Float32Array(rowCount),
    palm: new Float32Array(rowCount),
    prepared: new Float32Array(3 * rowCount),
    isLining: new Uint8Array(rowCount),
    lining: new Float32Array(3 * rowCount),
  };
  for (let row: number = 0; row < rowCount; ++row) {
    const v: number = vertices[row]!;
    rows.lip[row] = lip[v]!;
    rows.palm[row] = palm[v]!;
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

function paintRows(rows: IRows, tone: IHumanSkinTone): Float32Array {
  const skin: readonly [number, number, number] = tone.skin.rgb;
  if (skin[0] <= 0 || skin[1] <= 0 || skin[2] <= 0)
    throw new RangeError("Skin albedo must be positive to carry regional factors");
  const inv0: number = 1 / skin[0];
  const inv1: number = 1 / skin[1];
  const inv2: number = 1 / skin[2];
  const lipDelta0: number = tone.lip.rgb[0] * inv0 - 1;
  const lipDelta1: number = tone.lip.rgb[1] * inv1 - 1;
  const lipDelta2: number = tone.lip.rgb[2] * inv2 - 1;
  const palmDelta0: number = tone.palm.rgb[0] * inv0 - 1;
  const palmDelta1: number = tone.palm.rgb[1] * inv1 - 1;
  const palmDelta2: number = tone.palm.rgb[2] * inv2 - 1;
  const prepared: Float32Array = rows.prepared;
  const lining: Float32Array = rows.lining;
  const isLining: Uint8Array = rows.isLining;
  const lip: Float32Array = rows.lip;
  const palm: Float32Array = rows.palm;
  const rowCount: number = rows.vertices.length;
  const factors: Float32Array = new Float32Array(prepared.length);
  for (let row: number = 0, dst: number = 0; row < rowCount; ++row, dst += 3) {
    if (isLining[row] === 1) {
      factors[dst] = lining[dst]! * inv0;
      factors[dst + 1] = lining[dst + 1]! * inv1;
      factors[dst + 2] = lining[dst + 2]! * inv2;
    } else {
      const lw: number = lip[row]!;
      const pw: number = palm[row]!;
      factors[dst] = prepared[dst]! * (1 + lw * lipDelta0 + pw * palmDelta0);
      factors[dst + 1] = prepared[dst + 1]! * (1 + lw * lipDelta1 + pw * palmDelta1);
      factors[dst + 2] = prepared[dst + 2]! * (1 + lw * lipDelta2 + pw * palmDelta2);
    }
  }
  return factors;
}
