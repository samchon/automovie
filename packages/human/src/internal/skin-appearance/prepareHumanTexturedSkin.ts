import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPicture,
  AutoMovieGeometryRandom,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanEyeGlobe,
  IAutoMovieHumanPigmentation,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanSkinAppearance,
  IAutoMovieHumanSkinSites,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieResolvedBone,
  IAutoMovieTextureReference,
} from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import type { IHumanEyeGlobeSource } from "../head/eye-globe/IHumanEyeGlobeSource";
import { resolveHumanEyeGlobe } from "../head/eye-globe/resolveHumanEyeGlobe";
import type { IHumanSkinUnwrap } from "../skin-charts/IHumanSkinUnwrap";
import { rasterizeHumanSkinTexels } from "../skin-charts/rasterizeHumanSkinTexels";
import { splitHumanSkinMesh } from "../skin-charts/splitHumanSkinMesh";
import { unwrapHumanSkin } from "../skin-charts/unwrapHumanSkin";
import type { IHumanSkinMarkLayer } from "../skin-marks/IHumanSkinMarkLayer";
import type { IHumanSkinMarkTable } from "../skin-marks/IHumanSkinMarkTable";
import type { IHumanSkinPigmentChange } from "../skin-marks/IHumanSkinPigmentChange";
import type { IHumanSkinMarks } from "../skin-marks/IHumanSkinMarks";
import { listHumanSkinMarkLayers } from "../skin-marks/listHumanSkinMarkLayers";
import { prepareHumanSkinMarks } from "../skin-marks/prepareHumanSkinMarks";
import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import type { IHumanMicroRelief } from "../skin-relief/IHumanMicroRelief";
import { locateHumanFaceLandmarks } from "../skin-relief/locateHumanFaceLandmarks";
import { prepareHumanMicroRelief } from "../skin-relief/prepareHumanMicroRelief";
import { prepareHumanSkinRelief } from "../skin-relief/prepareHumanSkinRelief";
import { weighHumanFaceSkin } from "../skin-relief/weighHumanFaceSkin";
import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { copyPreparedMesh } from "../skin-rig/archive/copyPreparedMesh";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanLipTexels } from "./IHumanLipTexels";
import type { IHumanFaceGloss } from "./IHumanFaceGloss";
import type { IHumanNailTexels } from "./IHumanNailTexels";
import type { IHumanPoreTexels } from "./IHumanPoreTexels";
import type { IHumanSkinMarkTint } from "./IHumanSkinMarkTint";
import type { IHumanSkinPaint } from "./IHumanSkinPaint";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";
import type { IHumanSkinSites } from "./IHumanSkinSites";
import type { IHumanTexturedSkin } from "./IHumanTexturedSkin";
import { HUMAN_CONJUNCTIVA_RATIO } from "./HUMAN_CONJUNCTIVA_RATIO";
import { HUMAN_FACE_GLOSS } from "./HUMAN_FACE_GLOSS";
import { HUMAN_GLOSS_ROUGHNESS } from "./HUMAN_GLOSS_ROUGHNESS";
import { HUMAN_SCLERA_WHITE } from "./HUMAN_SCLERA_WHITE";
import { HUMAN_SKIN_DIFFUSION } from "./HUMAN_SKIN_DIFFUSION";
import { bakeHumanEyeGloss } from "./bakeHumanEyeGloss";
import { bakeHumanIris } from "./bakeHumanIris";
import { bakeHumanNailGloss } from "./bakeHumanNailGloss";
import { bakeHumanSkinMarks } from "./bakeHumanSkinMarks";
import { bakeHumanSkinRelief } from "./bakeHumanSkinRelief";
import { findHumanConjunctiva } from "./findHumanConjunctiva";
import { furrowHumanLips } from "./furrowHumanLips";
import { hideHumanFaceHollows } from "./hideHumanFaceHollows";
import { liftHumanSkinTone } from "./liftHumanSkinTone";
import { prepareHumanLipTexels } from "./prepareHumanLipTexels";
import { prepareHumanNailTexels } from "./prepareHumanNailTexels";
import { prepareHumanSkinMarkTints } from "./prepareHumanSkinMarkTints";
import { prepareHumanSkinAppearance } from "./prepareHumanSkinAppearance";
import { prepareHumanSkinRegions } from "./prepareHumanSkinRegions";
import { prepareHumanSkinTone } from "./prepareHumanSkinTone";
import { shadeHumanGlobe } from "./shadeHumanGlobe";
import { traceHumanLidEdges } from "./traceHumanLidEdges";
import { unwrapHumanGlobe } from "./unwrapHumanGlobe";
import { weighHumanFaceGloss } from "./weighHumanFaceGloss";
import { weighHumanLidMargins } from "./weighHumanLidMargins";
import { weighHumanSkinPlaces } from "./weighHumanSkinPlaces";
import { weighHumanSkinSites } from "./weighHumanSkinSites";
import { settleHumanSkinFinish } from "./settleHumanSkinFinish";

/**
 * Compose one wearer's authored skin and irises into a model that carries its
 * own textures, for a renderer or a file that cannot run a paint layer.
 *
 * Pigment and regional tone stay vertex colours, so later colour layers still
 * read them there. Images carry only what is finer than a vertex: the relief of
 * pores and wrinkles as a normal map, marks and the shade of the pores as a
 * multiplier over the tone, and
 * the gloss of lips, nails, pores and corneas. The grain of the body is a repeating tile, whose
 * detail an image over the whole skin cannot hold. The images of
 * the skin are laid out by one unwrapping of the rest surface, where the face, the
 * lips and the nails take the finer texel. They follow the skin through every pose and under every
 * light. The wall behind the lids has charts of its own and continues the corners
 * of the eyeball as conjunctiva. An omitted finish draws no image and splits no vertex, and omitted
 * pigmentation keeps the prepared tone and globes.
 *
 * The prepared skin is not written. Only the body's vertices change number, and
 * `sources` maps them back. Triangle order, poses and contact stay the same.
 *
 * @param prepared The immutable prepared skin.
 * @param author Authored pigmentation and finish, and the head whose eyeballs were measured.
 * @param size Image edge in pixels. The texel on the face is 0.16 mm at 4096
 *   pixels and grows as the edge shrinks. An image too small for the face is
 *   drawn at twice the edge or more, and named.
 */
export function prepareHumanTexturedSkin(
  prepared: Pick<
    IAutoMovieHumanPreparedSkin,
    "bodyMesh" | "coordinates" | "eyeMeshes" | "lidMargins" | "model" | "mouth" | "owners" | "restBones" | "revision"
  >,
  author: {
    appearance?: { skin?: IAutoMovieHumanSkinAppearance };
    pigmentation?: IAutoMovieHumanPigmentation;
    head?: IHumanEyeGlobeSource;
  },
  size: number = 4096,
): IHumanTexturedSkin {
  const settled: ReturnType<typeof settleHumanSkinFinish> =
    settleHumanSkinFinish(author.pigmentation, author.appearance?.skin);
  const { finish, pigmentation }: typeof settled = settled;
  const findings: IHumanAppearanceFinding[] = [...settled.findings];
  const globe: IAutoMovieHumanEyeGlobe.IDimensions = resolveHumanEyeGlobe(author.head?.face?.eyeGlobe);
  const read: ReturnType<typeof prepareHumanSkinAppearance> =
    prepareHumanSkinAppearance(prepared, undefined, finish !== undefined, globe);
  const paint: IHumanSkinPaint | undefined = read(pigmentation, finish);
  const { bodyMesh, model }: typeof prepared = prepared;
  // The conjunctiva goes on from the eyeball and takes the colour of its corners.
  const conjunctiva: number[] | null = finish === undefined || pigmentation === undefined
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
        base: tone.base,
        skin: {},
        edge: size,
      }
    : drawSkin(
        prepared, finish, pigmentation, conjunctiva, tone, paint,
        (change: IHumanSkinPigmentChange): IHumanSkinPaint => read(pigmentation, finish, change)!,
        paint?.roughness ?? material(model, "human.skin").roughness, size, carry,
      );
  if (drawn.edge !== size)
    findings.push({
      path: "size",
      reason: `An image of ${size} pixels does not hold the skin, and one of ${drawn.edge} is drawn.`,
    });
  let edges: ReturnType<typeof traceHumanLidEdges> = new Map();
  let iris: IAutoMovieTextureReference | null = null;
  let film: IAutoMovieTextureReference | null = null;
  if (pigmentation !== undefined && prepared.eyeMeshes.length > 0) {
    const sclera: [number, number, number] = rgb(material(model, "human.eye"));
    const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(bodyMesh);
    edges = traceHumanLidEdges(prepared, buffers?.positions ?? bodyMesh.positions);
    iris = carry(
      "iris", bakeHumanIris(pigmentation.iris, sclera, IRIS_SIZE, globe), IRIS_SIZE, "srgb",
      [pigmentation.iris, ...[...sclera, globe.radial, globe.limbusRadius, globe.pupilRadius].map(String)],
    );
    film = carry("film", bakeHumanEyeGloss(IRIS_SIZE, globe), IRIS_SIZE, "linear", [globe.radial, globe.limbusRadius].map(String));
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
          : { ...part, geometry: { type: "mesh", mesh: layGlobe(eye, prepared.restBones, edges) } };
      }),
      materials: model.materials.map((
        entry: IAutoMovieMaterial,
      ): IAutoMovieMaterial => {
        if (entry.id === "human.skin")
          return {
            ...entry,
            baseColor: { r: drawn.base[0], g: drawn.base[1], b: drawn.base[2], a: entry.baseColor.a, hex: null },
            roughness: paint?.roughness ?? entry.roughness,
            ...(typeof paint?.specularIntensity === "number" ? { specularIntensity: paint.specularIntensity } : {}),
            ...(typeof paint?.ior === "number" ? { ior: paint.ior } : {}),
            ...drawn.skin,
          };
        if (entry.id === "human.eye" && iris !== null)
          return {
            ...entry,
            baseColor: { r: 1, g: 1, b: 1, a: entry.baseColor.a, hex: null },
            ior: AQUEOUS,
            baseColorTexture: iris,
            roughness: HUMAN_GLOSS_ROUGHNESS.sclera,
            metallicRoughnessTexture: film,
          };
        return entry;
      }),
    },
    sources: drawn.sources,
    clipped: paint?.clipped ?? 0,
    findings,
  };
}

/** The body's drawn form: its mesh, vertex map and bound images. */
interface IDrawn {
  readonly mesh: IAutoMovieMesh;
  readonly sources: Int32Array;
  /** Material base under the vertex colours and the image. */
  readonly base: readonly [number, number, number];
  /** Edge of the skin's images, pixels. */
  readonly edge: number;
  readonly skin: Partial<Pick<
    IAutoMovieMaterial,
    | "baseColorTexture"
    | "detailNormalScale"
    | "detailNormalTexture"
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

/** ESTIMATE: texel on the face at `REFERENCE_SIZE` pixels, metres. */
const REFERENCE_TEXEL: number = 0.00016;

/** Image edge that `REFERENCE_TEXEL` belongs to, pixels. */
const REFERENCE_SIZE: number = 4096;

/**
 * Strength of the fine relief's slopes: `1.34 * 0.65`, times the 0.79 of a cheek.
 *
 * @reference Humanoit src/skin/material.js at ab8ca9cf (MIT): the normals of a face at
 *   its defaults; https://github.com/azakhary/humanoit
 */
const MICRO_SCALE: number = 0.688;

/**
 * ESTIMATE: height of the grain off the face over the source's. The furrows of its
 * tile are some 8 micrometres deep and those of a forearm 30 to 60. The tile is
 * filtered as it shrinks, so it takes a part of the difference.
 */
const BODY_GRAIN: number = 2.2;

/** ESTIMATE: height of the grain of the face over the source's, whose furrows are finer there. */
const FACE_GRAIN: number = 1.8;

/**
 * Index of refraction of the tear film and the aqueous humour.
 *
 * @reference Atchison and Smith 2000, "Optics of the Human Eye".
 */
const AQUEOUS: number = 1.336;

/**
 * Iris image edge, pixels. The iris spans about 225 of them, so each of the
 * 180 fibres keeps two pixels from half the iris radius outward.
 */
const IRIS_SIZE: number = 512;

/**
 * Share of each colour that a wholly hidden place of the face loses. What is left has
 * met skin more than once and is red.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the three shares, from the shade round its eyes
 */
const HOLLOW_SHADE: readonly [number, number, number] = [0.52, 0.68, 0.63];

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

/** A globe laid on the iris image, with the shade of its lids in place of its own vertex colours. */
function layGlobe(
  eye: IAutoMovieHumanPreparedSkinEye,
  bones: readonly IAutoMovieResolvedBone[],
  edges: ReturnType<typeof traceHumanLidEdges>,
): IAutoMovieMesh {
  const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(eye.mesh);
  const positions: ArrayLike<number> = buffers?.positions ?? eye.mesh.positions;
  const uvs: Float32Array = unwrapHumanGlobe(positions);
  const out: IAutoMovieMesh = copyPreparedMesh(eye.mesh);
  out.uvs = Array.from(uvs);
  const lids: ReturnType<typeof edges.get> = edges.get(eye.bone === "rightEye" ? 1 : -1);
  const middle: IAutoMovieResolvedBone | undefined = bones.find(({ bone }: IAutoMovieResolvedBone): boolean => bone === eye.bone);
  if (lids !== undefined && middle !== undefined) {
    const { x, y, z }: IAutoMovieResolvedBone["worldPosition"] = middle.worldPosition;
    out.colors = Array.from(shadeHumanGlobe(positions, [x, y, z], lids));
  }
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
  pigmentation: IAutoMovieHumanPigmentation | undefined,
  conjunctiva: readonly number[] | null,
  tone: ITone,
  paint: IHumanSkinPaint | undefined,
  cover: (change: IHumanSkinPigmentChange) => IHumanSkinPaint,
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
  const drawn: number[] | Float32Array = buffers?.positions ?? mesh.positions;
  const positions: number[] = Array.isArray(drawn) ? drawn : Array.from(drawn);
  const normals: ArrayLike<number> | null = buffers?.normals ?? mesh.normals;
  const corners: ArrayLike<number> | null = buffers?.indices ?? mesh.indices;
  if (corners === null || normals === null)
    throw new Error("Textured skin needs an indexed surface with normals.");
  const seed: number = finish.seed ?? 0;
  const face: IHumanFaceLandmarks | null = locateHumanFaceLandmarks(prepared);
  const regions: IHumanSkinRegions = prepareHumanSkinRegions(prepared, seed);
  const sites: IHumanSkinSites = weighHumanSkinSites(prepared, regions, face);
  const lips: IHumanLipTexels | null = regions.vermilion &&
    prepareHumanLipTexels(regions.vermilion, positions, corners, prepared.coordinates, furrowHumanLips(seed));
  const nails: IHumanNailTexels | null = pigmentation === undefined
    ? null
    : prepareHumanNailTexels(
        regions, corners, prepared.coordinates, prepareHumanSkinTone(pigmentation), tone.factors,
      );
  const wall: Uint8Array = findHumanConjunctiva(prepared, positions, corners);
  // The wall behind the lids lies within the face and has neither pores nor lines.
  const active: Uint8Array = new Uint8Array(corners.length / 3);
  for (let i: number = 0; i < corners.length; ++i)
    if (sites.face[corners[i]!]! > 0 && wall[(i / 3) | 0] === 0) active[(i / 3) | 0] = 1;
  // The furrows of the lips are drawn beside the lines and the grain of the face.
  const shaped: Uint8Array = active.map((fine: number, t: number): number =>
    wall[t] === 1 ? 0 : fine | (lips?.triangles[t] ?? 0));
  const texel: number = (REFERENCE_TEXEL * REFERENCE_SIZE) / size;
  const unwrap: IHumanSkinUnwrap = unwrapHumanSkin(
    positions,
    corners,
    AutoMovieGeometryMath.resolveMeshPhysicalVertices({
      positions, physicalVertices: mesh.physicalVertices,
    }).vertices,
    // The border of the lips and the free edge of a nail are finer than the texel of the body.
    active.map((fine: number, t: number): number =>
      wall[t] === 1 ? 2 : fine | (lips?.triangles[t] ?? 0) | (nails?.triangles[t] ?? 0)),
    size,
    texel,
  );
  const owners: Int32Array = rasterizeHumanSkinTexels(unwrap);
  const skin: {
    baseColorTexture?: IAutoMovieTextureReference;
    detailNormalScale?: number;
    detailNormalTexture?: IAutoMovieTextureReference;
    metallicRoughnessTexture?: IAutoMovieTextureReference;
    normalScale?: number;
    normalTexture?: IAutoMovieTextureReference;
    roughness?: number;
    specularIntensity?: number;
    specularIntensityTexture?: IAutoMovieTextureReference;
    subsurfaceRadius: IAutoMovieMaterial["subsurfaceRadius"];
  } = { subsurfaceRadius: HUMAN_SKIN_DIFFUSION };

  // The usual pores stand at half of the authored share.
  const grown: number = (finish.pores ?? 0.5) / 0.5;
  let places: ReturnType<typeof weighHumanSkinPlaces> | undefined;
  const layers: readonly IHumanSkinMarkLayer[] = listHumanSkinMarkLayers(
    finish, sites,
    (shares: IAutoMovieHumanSkinSites): Float32Array =>
      (places ??= weighHumanSkinPlaces(prepared, regions, sites, face))(shares),
    finish.marks === undefined
      ? undefined
      : closeTriangles(regions, wall, corners, positions.length / 3),
  );
  const marks: IHumanSkinMarks = prepareHumanSkinMarks({
    positions,
    indices: corners,
    ...(mesh.physicalVertices === undefined ? {} : { physicalVertices: mesh.physicalVertices }),
    coordinates: prepared.coordinates,
    owners: prepared.owners,
    fields: layers,
    // A disc of one texel's area on the chart each triangle lies in.
    filterRadiusMm: Float64Array.from(unwrap.charts.chart, (
      chart: number,
    ): number =>
      1000 / (unwrap.density[chart]! * Math.sqrt(Math.PI)),
    ),
  });

  const hidden: Float32Array | null = face && hideHumanFaceHollows(
    positions, normals, corners,
    Uint8Array.from(sites.face, (share: number, v: number): number => {
      const owner: string = prepared.owners[prepared.coordinates[3 * v]!]!;
      // The lips have their own fold, and nothing lights the mouth or the wall behind the lids.
      return owner.startsWith("eyelid.")
        ? 2
        : owner.startsWith("auricle.") || owner.startsWith("nose.nostril") ||
            (share > 0 && !owner.startsWith("lips") && !owner.startsWith("mouth.") && !owner.startsWith("eye."))
          ? 1
          : 0;
    }),
  );

  // Mucosa has neither pores nor lines.
  const margins: Float32Array = weighHumanLidMargins(prepared);
  const wet = (triangle: number, weights: readonly [number, number, number]): number =>
    Math.max(0, weights.reduce((sum: number, weight: number, k: number): number =>
      sum + weight * margins[corners[3 * triangle + k]!]!, 0));

  let pores: IHumanPoreTexels | null = null;
  // Height of the lines, the grain and the pores of the face.
  let facial: ((
    point: readonly number[], normal: readonly number[], triangle: number, weights: readonly [number, number, number],
  ) => number) | null = null;
  // Attenuate young-skin normal scale smoothly by wrinkle depth so 0.1 mm
  // primary lines stay delicate while old skin keeps full relief. The grain,
  // the pores and the marks are the same at every age.
  const scale: number = 0.42 + 0.58 * finish.wrinkles;
  if (face !== null) {
    const height: ReturnType<typeof prepareHumanSkinRelief> =
      prepareHumanSkinRelief(face, finish.wrinkles, seed, scale);
    const micro: IHumanMicroRelief = prepareHumanMicroRelief(texel);
    // The charts of the body share one density. The finer ones of the face hold
    // the grain themselves, and the tile shrinks below what is seen there.
    const coarse: number = unwrap.density.reduce((least: number, value: number): number => Math.min(least, value), Infinity);
    const turns: number = unwrap.size / (coarse * micro.tile.edge);
    skin.detailNormalTexture = {
      ...carry("grain", micro.tile.draw(), micro.tile.size, "linear", []),
      transform: { offset: { x: 0, y: 0 }, scale: { x: turns, y: turns }, rotationDeg: 0 },
      sampler: { wrapS: "repeat", wrapT: "repeat", minFilter: "linearMipmapLinear", magFilter: "linear" },
    };
    skin.detailNormalScale = grown * MICRO_SCALE * BODY_GRAIN;
    const grain: number = (grown * MICRO_SCALE * FACE_GRAIN) / scale;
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
        return grown * MICRO_SCALE * (1 - vermilion) * (1 - wet(triangle, weights)) *
          weighHumanFaceSkin(face, 1000 * point[1], normal[0]) * micro.cavity(point, normal);
      },
    };
    facial = (point, normal, triangle, weights): number => {
      const vermilion: number = lips?.triangles[triangle] === 1 ? lips.weigh(triangle, weights) : 0;
      const furrow: number = vermilion === 0 ? 0 : vermilion * lips!.detail(triangle, weights)[1];
      return furrow / scale + height(point[0]!, point[1]!, point[2]!, normal[0]!, vermilion) +
        grain * (1 - vermilion) * (1 - wet(triangle, weights)) *
          weighHumanFaceSkin(face, 1000 * point[1]!, normal[0]!) * micro.height(point, normal);
    };
  }
  const { raised }: IHumanSkinMarks = marks;
  if (face !== null || raised !== null) {
    const lines: typeof facial = facial;
    const cover: Float64Array = new Float64Array(layers.length);
    skin.normalTexture = carry("relief", bakeHumanSkinRelief(
      unwrap, owners, positions, normals,
      raised === null ? shaped : shaped.map((fine: number, t: number): number => fine | raised[t]!),
      (point, normal, triangle, weights): number => {
        let height: number = lines !== null && shaped[triangle] === 1
          ? lines(point, normal, triangle, weights)
          : 0;
        if (raised !== null && raised[triangle] === 1) {
          marks.sample(triangle, weights[0], weights[1], weights[2], cover);
          for (let f: number = 0; f < layers.length; ++f)
            height += (cover[f]! * layers[f]!.relief) / scale;
        }
        return height;
      },
    ), unwrap.size, "linear", [
      String(seed), String(finish.wrinkles),
      ...(grown === 1 ? [] : [`p:${grown}`]),
      ...(raised === null ? [] : [JSON.stringify(finish.marks)]),
    ]);
    skin.normalScale = scale;
  }

  if (regions.nail.vertices.length > 0) {
    const plate: Float32Array = new Float32Array(positions.length / 3);
    for (const { vertices, weights } of [regions.nail, regions.edge])
      for (let i: number = 0; i < vertices.length; ++i)
        plate[vertices[i]!] = plate[vertices[i]!]! + weights[i]!;
    // No light reaches the inside of a nostril to be thrown back.
    const dark: Uint8Array = Uint8Array.from(prepared.owners, (name: string): number =>
      Number(name.startsWith("nose.nostril")));
    // Oiliness is that of the body, and the material's roughness that of the cheek.
    const { body, cheek }: typeof HUMAN_FACE_GLOSS = HUMAN_FACE_GLOSS;
    const regional: readonly IHumanFaceGloss[] | null = face && Array.from(plate, (_: number, v: number): IHumanFaceGloss =>
      weighHumanFaceGloss(face, positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!, normals[3 * v]!));
    const gloss: ReturnType<typeof bakeHumanNailGloss> =
      bakeHumanNailGloss(unwrap, owners, plate, Float32Array.from(
        plate,
        (_: number, v: number): number => roughness * Math.sqrt((regional?.[v] ?? body).width / cheek.width),
      ), Float32Array.from(
        plate,
        (_: number, v: number): number => dark[prepared.coordinates[3 * v]!] === 1
          ? 0
          : (1 - (hidden?.[v] ?? 0)) * Math.min(1, finish.oiliness * (regional?.[v] ?? body).strength / body.strength),
      ), finish.oiliness, pores === null
        ? null
        : (triangle, weights): number => active[triangle] === 0
            ? 0
            : pores.depth(triangle, weights, lips?.triangles[triangle] === 1 ? lips.weigh(triangle, weights) : 0),
      nails?.weigh ?? null,
      // The conjunctiva is wet, and a dry one would end the eyeball with an edge.
      (triangle, weights): number => wall[triangle] === 1
        ? 1
        : lips?.triangles[triangle] === 1
          ? lips.weigh(triangle, weights)
          : wet(triangle, weights));
    // An image can only lower a value, so it holds the whole one over a material of one.
    skin.roughness = 1;
    skin.metallicRoughnessTexture = carry("nail", gloss.roughness, unwrap.size, "linear", [
      String(roughness), ...(nails === null ? [] : ["nails"]), ...(grown === 1 ? [] : [`p:${grown}`]),
    ]);
    skin.specularIntensity = 1;
    skin.specularIntensityTexture = carry(
      "oil", gloss.strength, unwrap.size, "linear", [
        String(finish.oiliness), ...(nails === null ? [] : ["nails"]), ...(grown === 1 ? [] : [`p:${grown}`]),
      ],
    );
  }

  // Without an authored pigment the lips keep the prepared colour.
  const red: IHumanLipTexels | null = pigmentation === undefined ? null : lips;
  const { tints, most }: ReturnType<typeof prepareHumanSkinMarkTints> =
    prepareHumanSkinMarkTints(layers, pigmentation, paint, cover, tone.factors, corners);
  const lift: [number, number, number] = [1, 1, 1];
  most.forEach((ratio: readonly [number, number, number], f: number): void => {
    if (marks.tables[f]!.count > 0)
      for (let c: number = 0; c < 3; ++c) lift[c] = lift[c]! * Math.max(1, ratio[c]!);
  });
  const lifted: ReturnType<typeof liftHumanSkinTone> | null = Math.max(...lift) === 1
    ? null
    : liftHumanSkinTone(
        tone.base, tone.factors, corners, lift,
        conjunctiva === null ? null : { color: conjunctiva, triangles: wall },
      );
  if (marks.tables.some((table: IHumanSkinMarkTable): boolean => table.count > 0) || red !== null || nails !== null || pores !== null)
    skin.baseColorTexture = carry(
      "marks", bakeHumanSkinMarks(unwrap, owners, marks, tints, red, pores, lifted?.headroom ?? null, nails), unwrap.size, "srgb",
      [
        String(seed),
        red === null ? "none" : "lip",
        pores === null ? "none" : "pores",
        ...(nails === null ? [] : ["nails"]),
        finish.freckles === undefined
          ? "none"
          : `f:${finish.freckles.density}:${finish.freckles.diameterMm}:${finish.freckles.contrast}`,
        finish.moles === undefined
          ? "none"
          : `m:${finish.moles.count}:${finish.moles.diameterMm}:${finish.moles.contrast}`,
        finish.acne === undefined
          ? "none"
          : `a:${finish.acne.density}:${finish.acne.diameterMm}:${finish.acne.severity}`,
        ...(grown === 1 ? [] : [`p:${grown}`]),
        ...(finish.marks === undefined ? [] : [JSON.stringify(finish.marks)]),
        // The nails, the marks and the room for lighter ones follow every colour of the skin.
        ...(nails === null && lifted === null && tints.every((tint: IHumanSkinMarkTint): boolean => tint.local === null)
          ? []
          : [JSON.stringify([pigmentation, finish.flush, finish.eyeShade])]),
      ],
    );
  const split: IAutoMovieMesh = splitHumanSkinMesh(mesh, unwrap, lifted?.factors ?? tone.factors);
  const colors: number[] | Float32Array = readPreparedMeshBuffers(split)!.colors!;
  if (hidden !== null)
    for (let i: number = 0; i < unwrap.sources.length; ++i)
      for (let c: number = 0; c < 3; ++c)
        colors[3 * i + c] = colors[3 * i + c]! * (1 - HOLLOW_SHADE[c]! * hidden[unwrap.sources[i]!]!);
  const base: readonly [number, number, number] = lifted?.base ?? tone.base;
  const white: readonly number[] | null = lifted?.wall ?? conjunctiva;
  // No chart spans the edge of the wall, so its vertices belong to it alone.
  if (white !== null) {
    const shade: Float32Array = shadeWall(prepared, positions, corners, wall);
    for (let i: number = 0; i < unwrap.indices.length; ++i)
      if (wall[(i / 3) | 0] === 1)
        for (let c: number = 0; c < 3; ++c)
          colors[3 * unwrap.indices[i]! + c] = shade[3 * corners[i]! + c]! * white[c]! / base[c]!;
    roundWall(prepared, split, wall);
  }
  return {
    mesh: split,
    sources: unwrap.sources,
    base,
    skin,
    edge: unwrap.size,
  };
}

/**
 * Turn the normals of the wall behind the lids away from the middle of the eyeball beside it.
 *
 * The wall is a hollow around the ball, and its own normals face the ball. Lit by them it
 * would end the white of the eye with an edge of another brightness, where the conjunctiva of
 * a person goes on over the ball without one.
 */
function roundWall(
  skin: Pick<IAutoMovieHumanPreparedSkin, "restBones">, split: IAutoMovieMesh, wall: Uint8Array,
): void {
  const { positions, normals, indices }: IPreparedMeshBuffers = readPreparedMeshBuffers(split)!;
  const placed: ArrayLike<number> = positions ?? split.positions;
  const turned: number[] | Float32Array = normals ?? split.normals!;
  for (const { bone, worldPosition: { x, y, z } } of skin.restBones) {
    if (bone !== "leftEye" && bone !== "rightEye") continue;
    for (let i: number = 0; i < indices!.length; ++i) {
      const at: number = 3 * indices![i]!;
      if (wall[(i / 3) | 0] === 0 || placed[at + 2]! * z <= 0) continue;
      const [dx, dy, dz]: [number, number, number] = [placed[at]! - x, placed[at + 1]! - y, placed[at + 2]! - z];
      const length: number = Math.hypot(dx, dy, dz);
      if (length === 0) continue;
      turned[at] = dx / length;
      turned[at + 1] = dy / length;
      turned[at + 2] = dz / length;
    }
  }
}

/** Shade that the lids lay on the wall behind them as on the eyeball, three factors per vertex. */
function shadeWall(
  skin: Pick<IAutoMovieHumanPreparedSkin, "coordinates" | "owners" | "restBones">,
  positions: ArrayLike<number>, corners: ArrayLike<number>, wall: Uint8Array,
): Float32Array {
  const out: Float32Array = new Float32Array(positions.length).fill(1);
  const edges: ReturnType<typeof traceHumanLidEdges> = traceHumanLidEdges(skin, positions);
  for (const { bone, worldPosition: { x, y, z } } of skin.restBones) {
    const lids: ReturnType<typeof edges.get> = bone === "rightEye" ? edges.get(1) : bone === "leftEye" ? edges.get(-1) : undefined;
    if (lids === undefined) continue;
    const vertices: number[] = [...new Set(Array.from(corners, Number).filter((v: number, i: number): boolean =>
      wall[(i / 3) | 0] === 1 && positions[3 * v + 2]! * z > 0))];
    const shade: Float32Array = shadeHumanGlobe(
      vertices.flatMap((v: number): number[] => [positions[3 * v]! - x, positions[3 * v + 1]! - y, positions[3 * v + 2]! - z]),
      [x, y, z], lids,
    );
    vertices.forEach((v: number, i: number): void => out.set(shade.subarray(3 * i, 3 * i + 3), 3 * v));
  }
  return out;
}

/** One per triangle that lies wholly on the lining of the mouth, a nail or the wall behind the lids. */
function closeTriangles(regions: IHumanSkinRegions, wall: Uint8Array, corners: ArrayLike<number>, count: number): Uint8Array {
  const covered: Uint8Array = new Uint8Array(count);
  for (const vertices of [regions.lining, regions.nail.vertices, regions.edge.vertices])
    for (let i: number = 0; i < vertices.length; ++i) covered[vertices[i]!] = 1;
  return wall.map((walled: number, t: number): number =>
    walled === 1 || (covered[corners[3 * t]!]! + covered[corners[3 * t + 1]!]! + covered[corners[3 * t + 2]!]! === 3)
      ? 1
      : 0);
}
