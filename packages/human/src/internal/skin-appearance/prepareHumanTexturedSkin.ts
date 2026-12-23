import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPicture,
  AutoMovieGeometryRandom,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanPigmentation,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanSkinAppearance,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieTextureReference,
} from "@automovie/interface";

import type { IHumanSkinUnwrap } from "../skin-charts/IHumanSkinUnwrap";
import { partitionHumanEyeGlobeCharts } from "../skin-charts/partitionHumanEyeGlobeCharts";
import { rasterizeHumanSkinTexels } from "../skin-charts/rasterizeHumanSkinTexels";
import { splitHumanSkinMesh } from "../skin-charts/splitHumanSkinMesh";
import { unwrapHumanSkin } from "../skin-charts/unwrapHumanSkin";
import type { IHumanSkinMarks } from "../skin-marks/IHumanSkinMarks";
import { prepareHumanSkinMarks } from "../skin-marks/prepareHumanSkinMarks";
import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import { locateHumanFaceLandmarks } from "../skin-relief/locateHumanFaceLandmarks";
import { prepareHumanMicroRelief } from "../skin-relief/prepareHumanMicroRelief";
import { prepareHumanSkinRelief } from "../skin-relief/prepareHumanSkinRelief";
import { weighHumanFaceSkin } from "../skin-relief/weighHumanFaceSkin";
import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { copyPreparedMesh } from "../skin-rig/archive/copyPreparedMesh";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanLipTexels } from "./IHumanLipTexels";
import type { IHumanPoreTexels } from "./IHumanPoreTexels";
import type { IHumanSkinPaint } from "./IHumanSkinPaint";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";
import type { IHumanSkinSites } from "./IHumanSkinSites";
import type { IHumanTexturedSkin } from "./IHumanTexturedSkin";
import { HUMAN_CONJUNCTIVA_RATIO } from "./HUMAN_CONJUNCTIVA_RATIO";
import { HUMAN_GLOSS_ROUGHNESS } from "./HUMAN_GLOSS_ROUGHNESS";
import { HUMAN_SCLERA_WHITE } from "./HUMAN_SCLERA_WHITE";
import { HUMAN_SKIN_DIFFUSION } from "./HUMAN_SKIN_DIFFUSION";
import { bakeHumanEyeGloss } from "./bakeHumanEyeGloss";
import { bakeHumanIris } from "./bakeHumanIris";
import { bakeHumanNailGloss } from "./bakeHumanNailGloss";
import { bakeHumanSkinMarks } from "./bakeHumanSkinMarks";
import { bakeHumanSkinRelief } from "./bakeHumanSkinRelief";
import { findHumanConjunctiva } from "./findHumanConjunctiva";
import { prepareHumanLipTexels } from "./prepareHumanLipTexels";
import { prepareHumanSkinAppearance } from "./prepareHumanSkinAppearance";
import { prepareHumanSkinRegions } from "./prepareHumanSkinRegions";
import { unwrapHumanGlobe } from "./unwrapHumanGlobe";
import { weighHumanFaceOil } from "./weighHumanFaceOil";
import { weighHumanSkinSites } from "./weighHumanSkinSites";

/**
 * Compose one wearer's authored skin and irises into a model that carries its
 * own textures, for a renderer or a file that cannot run a paint layer.
 *
 * Pigment and regional tone stay vertex colours, so later colour layers still
 * read them there. Images carry only what is finer than a vertex: the relief of
 * pores and wrinkles as a normal map, marks and the shade of the pores as a
 * multiplier over the tone, and
 * the gloss of nails, pores and corneas. Those of
 * the skin are laid out by one unwrapping of the rest surface, where the face takes
 * the finer texel. They follow the skin through every pose and under every
 * light. The wall behind the lids has charts of its own and continues the corners
 * of the eyeball as conjunctiva. An omitted finish draws no image and splits no vertex, and omitted
 * pigmentation keeps the prepared tone and globes.
 *
 * The prepared skin is not written. Only the body's vertices change number, and
 * `sources` maps them back. Triangle order, poses and contact stay the same.
 *
 * @param prepared The immutable prepared skin.
 * @param author Authored pigmentation and finish.
 * @param size Image edge in pixels. It sets the texel on the face by UMA's
 *   density of 0.16 mm at 4096 pixels.
 * @throws {RangeError} For a value outside the contracts, or an image too small
 *   for the face.
 */
export function prepareHumanTexturedSkin(
  prepared: Pick<
    IAutoMovieHumanPreparedSkin,
    "bodyMesh" | "coordinates" | "eyeMeshes" | "model" | "mouth" | "owners" | "restBones" | "revision"
  >,
  author: { appearance?: { skin?: IAutoMovieHumanSkinAppearance }; pigmentation?: IAutoMovieHumanPigmentation },
  size: number = 4096,
): IHumanTexturedSkin {
  const finish: IAutoMovieHumanSkinAppearance | undefined = author.appearance?.skin;
  const paint: IHumanSkinPaint | undefined =
    prepareHumanSkinAppearance(prepared, undefined, finish !== undefined)(author.pigmentation, finish);
  const { bodyMesh, model }: typeof prepared = prepared;
  // The conjunctiva goes on from the eyeball and takes the colour of its corners.
  const conjunctiva: number[] | null = finish === undefined || author.pigmentation === undefined
    ? null
    : rgb(material(model, "human.eye")).map((eye: number, c: number): number =>
        eye * HUMAN_SCLERA_WHITE[c]! * HUMAN_CONJUNCTIVA_RATIO[c]!);
  const tone: ITone = layTone(bodyMesh, material(model, "human.skin"), paint, conjunctiva);
  const images: IAutoMovieImage[] = [...(model.images ?? [])];

  /**
   * Carry one RGB or grey-alpha image. Its id digests everything it was drawn from, so equal
   * images share an id and no authored value or shape shows in a published file.
   */
  function carry(
    kind: string, pixels: Uint8Array, edge: number, colorSpace: "srgb" | "linear", tokens: readonly string[],
  ): IAutoMovieTextureReference {
    const id: string = `human.${kind}.${AutoMovieGeometryRandom.deriveSeed(
      prepared.revision, kind, String(edge), ...tokens,
    )}`;
    images.push({
      id,
      mimeType: "image/png",
      data: AutoMovieGeometryPicture.encodeAutoMoviePng({
        width: edge,
        height: edge,
        channels: (pixels.length / (edge * edge)) as 2 | 3,
        pixels,
      }),
    });
    return {
      asset: id,
      texCoord: 0,
      colorSpace,
      sampler: {
        wrapS: "clamp",
        wrapT: "clamp",
        minFilter: "linearMipmapLinear",
        magFilter: "linear",
      },
    };
  }

  const drawn: IDrawn = finish === undefined
    ? {
        mesh: Object.assign(copyPreparedMesh(bodyMesh), {
          colors: Array.from(tone.factors),
        }),
        sources: Int32Array.from(
          { length: tone.factors.length / 3 },
          (_: unknown, v: number): number => v,
        ),
        skin: {},
      }
    : drawSkin(
        prepared, finish, author.pigmentation !== undefined, conjunctiva, tone, paint?.roughness ?? material(model, "human.skin").roughness, size, carry,
      );
  let iris: IAutoMovieTextureReference | null = null;
  let film: IAutoMovieTextureReference | null = null;
  if (author.pigmentation !== undefined && prepared.eyeMeshes.length > 0) {
    const sclera: [number, number, number] = rgb(material(model, "human.eye"));
    iris = carry(
      "iris", bakeHumanIris(author.pigmentation.iris, sclera, IRIS_SIZE), IRIS_SIZE, "srgb",
      [author.pigmentation.iris, String(sclera[0]), String(sclera[1]), String(sclera[2])],
    );
    film = carry("film", bakeHumanEyeGloss(IRIS_SIZE), IRIS_SIZE, "linear", []);
  }
  return {
    model: {
      ...model,
      images,
      parts: model.parts.map((
        part: IAutoMovieModelPart,
      ): IAutoMovieModelPart => {
        if (part.id === "body")
          return { ...part, geometry: { type: "mesh", mesh: drawn.mesh } };
        const eye: IAutoMovieHumanPreparedSkinEye | undefined = iris === null
          ? undefined
          : prepared.eyeMeshes.find(
              (entry: IAutoMovieHumanPreparedSkinEye): boolean => entry.name === part.id,
            );
        return eye === undefined
          ? part
          : { ...part, geometry: { type: "mesh", mesh: layGlobe(eye) } };
      }),
      materials: model.materials.map((
        entry: IAutoMovieMaterial,
      ): IAutoMovieMaterial => {
        if (entry.id === "human.skin")
          return {
            ...entry,
            baseColor: { r: tone.base[0], g: tone.base[1], b: tone.base[2], a: entry.baseColor.a, hex: null },
            roughness: paint?.roughness ?? entry.roughness,
            ...(typeof paint?.specularIntensity === "number" ? { specularIntensity: paint.specularIntensity } : {}),
            ...(typeof paint?.ior === "number" ? { ior: paint.ior } : {}),
            ...drawn.skin,
          };
        if (entry.id === "human.eye" && iris !== null)
          return {
            ...entry,
            baseColor: { r: 1, g: 1, b: 1, a: entry.baseColor.a, hex: null },
            baseColorTexture: iris,
            roughness: HUMAN_GLOSS_ROUGHNESS.sclera,
            metallicRoughnessTexture: film,
          };
        return entry;
      }),
    },
    sources: drawn.sources,
    clipped: paint?.clipped ?? 0,
  };
}

/** The body's drawn form: its mesh, vertex map and bound images. */
interface IDrawn {
  readonly mesh: IAutoMovieMesh;
  readonly sources: Int32Array;
  readonly skin: Partial<Pick<
    IAutoMovieMaterial,
    | "baseColorTexture"
    | "metallicRoughnessTexture"
    | "normalScale"
    | "normalTexture"
    | "roughness"
    | "specularIntensity"
    | "specularIntensityTexture"
    | "subsurfaceRadius"
  >>;
}

/** A material base and the factors over it, every factor at most one. */
interface ITone {
  readonly base: readonly [number, number, number];
  readonly factors: Float32Array;
}

/** UMA's texel on the face at `UMA_SIZE` pixels, metres. */
const UMA_TEXEL: number = 0.00016;

/** Image edge UMA bakes its face at, pixels. */
const UMA_SIZE: number = 4096;

/**
 * Strength of the fine relief's slopes: `1.34 * 0.65`, the normals of a face at the
 * defaults of Humanoit's src/skin/material.js at ab8ca9cf (MIT), times the 0.79
 * its cheeks take.
 */
const MICRO_SCALE: number = 0.688;

/**
 * Iris image edge, pixels. The iris spans about 225 of them, so each of UMA's
 * 180 fibres keeps two pixels from half the iris radius outward.
 */
const IRIS_SIZE: number = 512;

function material(model: IAutoMovieModel, id: string): IAutoMovieMaterial {
  const found: IAutoMovieMaterial | undefined = model.materials.find(
    (entry: IAutoMovieMaterial): boolean => entry.id === id,
  );
  if (found === undefined)
    throw new Error(`Missing the prepared material ${id}.`);
  return found;
}

function rgb(entry: IAutoMovieMaterial): [number, number, number] {
  return [entry.baseColor.r, entry.baseColor.g, entry.baseColor.b];
}

/** A globe laid on the iris image, its own vertex colours left out. */
function layGlobe(eye: IAutoMovieHumanPreparedSkinEye): IAutoMovieMesh {
  const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(eye.mesh);
  const positions: ArrayLike<number> = buffers?.positions ?? eye.mesh.positions;
  const indices: ArrayLike<number> | null = buffers?.indices ?? eye.mesh.indices;
  if (indices !== null) {
    partitionHumanEyeGlobeCharts(
      eye.bone === "leftEye" ? "left" : "right",
      positions,
      indices,
    );
  }
  const uvs: Float32Array = unwrapHumanGlobe(positions);
  const out: IAutoMovieMesh = copyPreparedMesh(eye.mesh);
  out.uvs = Array.from(uvs);
  return out;
}

/**
 * Put the resolved tone on a base that no vertex exceeds. A mesh colour may not
 * pass one, while a palm is lighter than the ordinary skin and the conjunctiva
 * lighter still.
 */
function layTone(
  mesh: IAutoMovieMesh,
  skin: IAutoMovieMaterial,
  paint: IHumanSkinPaint | undefined,
  conjunctiva: readonly number[] | null,
): ITone {
  const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(
    mesh,
  );
  const own: ArrayLike<number> | undefined = buffers?.colors ?? mesh.colors;
  const length: number = (buffers?.positions ?? mesh.positions).length;
  const factors: Float32Array = own === undefined
    ? new Float32Array(length).fill(1)
    : Float32Array.from(own);
  if (paint !== undefined) {
    const paintVertices: Uint32Array = paint.vertices;
    const paintFactors: Float32Array = paint.factors;
    for (let row: number = 0; row < paintVertices.length; ++row) {
      const dst: number = 3 * paintVertices[row]!;
      const src: number = 3 * row;
      factors[dst] = paintFactors[src]!;
      factors[dst + 1] = paintFactors[src + 1]!;
      factors[dst + 2] = paintFactors[src + 2]!;
    }
  }
  const base: [number, number, number] = [...(paint?.base ?? rgb(skin))];
  for (let c: number = 0; c < 3; ++c) {
    let most: number = conjunctiva === null ? 0 : conjunctiva[c]! / base[c]!;
    for (let i: number = c; i < length; i += 3)
      most = Math.max(most, factors[i]!);
    if (most <= 1) continue;
    base[c] = Math.min(1, base[c]! * most);
    for (let i: number = c; i < length; i += 3)
      factors[i] = Math.min(1, factors[i]! / most);
  }
  return { base, factors };
}

/** Unwrap the body, bake its images and split its mesh. */
function drawSkin(
  prepared: Parameters<typeof prepareHumanTexturedSkin>[0],
  finish: IAutoMovieHumanSkinAppearance,
  pigmented: boolean,
  conjunctiva: readonly number[] | null,
  tone: ITone,
  roughness: number,
  size: number,
  carry: (
    kind: string, pixels: Uint8Array, edge: number, colorSpace: "srgb" | "linear", tokens: readonly string[],
  ) => IAutoMovieTextureReference,
): IDrawn {
  const mesh: IAutoMovieMesh = prepared.bodyMesh;
  const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(
    mesh,
  );
  const positions: number[] = buffers?.positions === undefined
    ? mesh.positions
    : Array.from(buffers.positions);
  const normals: ArrayLike<number> | null = buffers?.normals ?? mesh.normals;
  const corners: ArrayLike<number> | null = buffers?.indices ?? mesh.indices;
  if (corners === null || normals === null)
    throw new Error("Textured skin needs an indexed surface with normals.");
  const seed: number = finish.seed ?? 0;
  const face: IHumanFaceLandmarks | null = locateHumanFaceLandmarks(prepared);
  const regions: IHumanSkinRegions = prepareHumanSkinRegions(prepared);
  const sites: IHumanSkinSites = weighHumanSkinSites(prepared, regions, face);
  const lips: IHumanLipTexels | null = regions.vermilion &&
    prepareHumanLipTexels(regions.vermilion, positions, corners, prepared.coordinates);
  const active: Uint8Array = new Uint8Array(corners.length / 3);
  for (let i: number = 0; i < corners.length; ++i)
    if (sites.face[corners[i]!]! > 0) active[(i / 3) | 0] = 1;
  const wall: Uint8Array = findHumanConjunctiva(prepared, positions, corners);
  const texel: number = (UMA_TEXEL * UMA_SIZE) / size;
  const unwrap: IHumanSkinUnwrap = unwrapHumanSkin(
    positions,
    corners,
    AutoMovieGeometryMath.resolveMeshPhysicalVertices({
      positions, physicalVertices: mesh.physicalVertices,
    }).vertices,
    active.map((fine: number, t: number): number => wall[t] === 1 ? 2 : fine),
    size,
    texel,
  );
  const owners: Int32Array = rasterizeHumanSkinTexels(unwrap);
  const skin: {
    baseColorTexture?: IAutoMovieTextureReference;
    metallicRoughnessTexture?: IAutoMovieTextureReference;
    normalScale?: number;
    normalTexture?: IAutoMovieTextureReference;
    roughness?: number;
    specularIntensity?: number;
    specularIntensityTexture?: IAutoMovieTextureReference;
    subsurfaceRadius: IAutoMovieMaterial["subsurfaceRadius"];
  } = { subsurfaceRadius: HUMAN_SKIN_DIFFUSION };

  let pores: IHumanPoreTexels | null = null;
  if (face !== null) {
    // Attenuate young-skin normal scale smoothly by wrinkle depth so 0.1 mm
    // primary lines stay delicate while old skin keeps full relief. The grain and
    // the pores are the same at every age.
    const scale: number = 0.42 + 0.58 * finish.wrinkles;
    const height: ReturnType<typeof prepareHumanSkinRelief> =
      prepareHumanSkinRelief(face, finish.wrinkles, seed, scale);
    const micro: ReturnType<typeof prepareHumanMicroRelief> =
      prepareHumanMicroRelief(texel);
    const grain: number = MICRO_SCALE / scale;
    skin.normalTexture = carry("relief", bakeHumanSkinRelief(
      unwrap, owners, positions, normals, active,
      (point, normal, triangle, weights): number => {
        const vermilion: number = lips?.triangles[triangle] === 1 ? lips.weigh(triangle, weights) : 0;
        return height(point[0]!, point[1]!, point[2]!, normal[0]!, vermilion) +
          grain * (1 - vermilion) *
            weighHumanFaceSkin(face, 1000 * point[1]!, normal[0]!) * micro.height(point, normal);
      },
    ), size, "linear", [String(seed), String(finish.wrinkles)]);
    skin.normalScale = scale;
    pores = {
      triangles: active,
      depth(triangle, weights, vermilion): number {
        const point: [number, number, number] = [0, 0, 0];
        const normal: [number, number, number] = [0, 0, 0];
        for (let k: number = 0; k < 3; ++k) {
          const at: number = 3 * corners[3 * triangle + k]!;
          for (let d: number = 0; d < 3; ++d) {
            point[d]! += weights[k]! * positions[at + d]!;
            normal[d]! += Math.max(0, weights[k]!) * normals[at + d]!;
          }
        }
        const length: number = Math.hypot(...normal);
        if (length === 0) return 0;
        for (let d: number = 0; d < 3; ++d) normal[d]! /= length;
        return MICRO_SCALE * (1 - vermilion) *
          weighHumanFaceSkin(face, 1000 * point[1], normal[0]) * micro.cavity(point, normal);
      },
    };
  }

  if (regions.nail.vertices.length > 0) {
    const plate: Float32Array = new Float32Array(positions.length / 3);
    for (const { vertices, weights } of [regions.nail, regions.edge])
      for (let i: number = 0; i < vertices.length; ++i)
        plate[vertices[i]!] = plate[vertices[i]!]! + weights[i]!;
    const gloss: ReturnType<typeof bakeHumanNailGloss> =
      bakeHumanNailGloss(unwrap, owners, plate, roughness, Float32Array.from(
        plate,
        (_: number, v: number): number => Math.min(1, finish.oiliness * (face === null
          ? 1
          : weighHumanFaceOil(
              face, positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!, normals[3 * v]!,
            ))),
      ), finish.oiliness, pores === null
        ? null
        : (triangle, weights): number => active[triangle] === 0
            ? 0
            : pores.depth(triangle, weights, lips?.triangles[triangle] === 1 ? lips.weigh(triangle, weights) : 0));
    // An image can only lower a value, so it holds the whole one over a material of one.
    skin.roughness = 1;
    skin.metallicRoughnessTexture = carry("nail", gloss.roughness, size, "linear", [String(roughness)]);
    skin.specularIntensity = 1;
    skin.specularIntensityTexture = carry(
      "oil", gloss.strength, size, "linear", [String(finish.oiliness)],
    );
  }

  const marks: IHumanSkinMarks = prepareHumanSkinMarks({
    positions,
    indices: corners,
    ...(mesh.physicalVertices === undefined ? {} : { physicalVertices: mesh.physicalVertices }),
    coordinates: prepared.coordinates,
    owners: prepared.owners,
    freckleWeights: sites.freckle,
    moleWeights: sites.mole,
    acneWeights: sites.acne,
    appearance: finish,
    // A disc of one texel's area on the chart each triangle lies in.
    filterRadiusMm: Float64Array.from(unwrap.charts.chart, (
      chart: number,
    ): number =>
      1000 / (unwrap.density[chart]! * Math.sqrt(Math.PI)),
    ),
  });
  // Without an authored pigment the lips keep the prepared colour.
  const red: IHumanLipTexels | null = pigmented ? lips : null;
  if (marks.freckles.count + marks.moles.count + marks.acne.count > 0 || red !== null || pores !== null)
    skin.baseColorTexture = carry(
      "marks", bakeHumanSkinMarks(unwrap, owners, marks, red, pores), size, "srgb",
      [
        String(seed),
        red === null ? "none" : "lip",
        pores === null ? "none" : "pores",
        finish.freckles === undefined
          ? "none"
          : `f:${finish.freckles.density}:${finish.freckles.diameterMm}:${finish.freckles.contrast}`,
        finish.moles === undefined
          ? "none"
          : `m:${finish.moles.count}:${finish.moles.diameterMm}:${finish.moles.contrast}`,
        finish.acne === undefined
          ? "none"
          : `a:${finish.acne.density}:${finish.acne.diameterMm}:${finish.acne.severity}`,
      ],
    );
  const split: IAutoMovieMesh = splitHumanSkinMesh(mesh, unwrap, tone.factors);
  const colors: number[] | Float32Array = readPreparedMeshBuffers(split)!.colors!;
  // No chart spans the edge of the wall, so its vertices belong to it alone.
  if (conjunctiva !== null)
    for (let i: number = 0; i < unwrap.indices.length; ++i)
      if (wall[(i / 3) | 0] === 1)
        for (let c: number = 0; c < 3; ++c)
          colors[3 * unwrap.indices[i]! + c] = conjunctiva[c]! / tone.base[c]!;
  return {
    mesh: split,
    sources: unwrap.sources,
    skin,
  };
}
