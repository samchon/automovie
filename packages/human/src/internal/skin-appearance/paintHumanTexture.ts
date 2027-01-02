import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPicture,
  AutoMovieGeometryRandom,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanPair,
  IAutoMovieHumanPigmentation,
  IAutoMovieHumanPlacedSkinMark,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanSkinAppearance,
  IAutoMovieHumanSkinSites,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieTextureReference,
} from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { HUMAN_LID_OWNERS } from "../eye-rig/HUMAN_LID_OWNERS";
import type { IHumanEyeGlobeSource } from "../head/eye-globe/IHumanEyeGlobeSource";
import { resolveHumanEyeGlobe } from "../head/eye-globe/resolveHumanEyeGlobe";
import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import type { IHumanSurfaceNet } from "../profile-loft/IHumanSurfaceNet";
import type { IHumanSkinUnwrap } from "../skin-charts/IHumanSkinUnwrap";
import { gatherHumanSkinRows } from "../skin-charts/gatherHumanSkinRows";
import { rasterizeHumanSkinTexels } from "../skin-charts/rasterizeHumanSkinTexels";
import { unwrapHumanSkin } from "../skin-charts/unwrapHumanSkin";
import type { IHumanPlacedSkinMark } from "../skin-marks/IHumanPlacedSkinMark";
import type { IHumanSkinMarkLayer } from "../skin-marks/IHumanSkinMarkLayer";
import type { IHumanSkinMarkTable } from "../skin-marks/IHumanSkinMarkTable";
import type { IHumanSkinMarks } from "../skin-marks/IHumanSkinMarks";
import type { IHumanSkinPigmentChange } from "../skin-marks/IHumanSkinPigmentChange";
import { castHumanSkinMarks } from "../skin-marks/castHumanSkinMarks";
import { listHumanSkinMarkLayers } from "../skin-marks/listHumanSkinMarkLayers";
import { prepareHumanSkinMarks } from "../skin-marks/prepareHumanSkinMarks";
import { HUMAN_PORE } from "../skin-relief/HUMAN_PORE";
import { HUMAN_SKIN_GRAIN } from "../skin-relief/HUMAN_SKIN_GRAIN";
import type { IHumanFaceCompression } from "../skin-relief/IHumanFaceCompression";
import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import type { IHumanMicroRelief } from "../skin-relief/IHumanMicroRelief";
import type { drawHumanSkinGrain } from "../skin-relief/drawHumanSkinGrain";
import { locateHumanFaceLandmarks } from "../skin-relief/locateHumanFaceLandmarks";
import { measureHumanFaceCompression } from "../skin-relief/measureHumanFaceCompression";
import { prepareHumanCompressionWrinkles } from "../skin-relief/prepareHumanCompressionWrinkles";
import { prepareHumanMicroRelief } from "../skin-relief/prepareHumanMicroRelief";
import { prepareHumanSkinRelief } from "../skin-relief/prepareHumanSkinRelief";
import { weighHumanFaceSkin } from "../skin-relief/weighHumanFaceSkin";
import { HUMAN_EYE_POCKET_OWNERS } from "../skin-rig/HUMAN_EYE_POCKET_OWNERS";
import { copyPreparedMesh } from "../skin-rig/archive/copyPreparedMesh";
import { HUMAN_FACE_GLOSS } from "./HUMAN_FACE_GLOSS";
import { HUMAN_GLOBE_FRONT } from "./HUMAN_GLOBE_FRONT";
import { HUMAN_GLOSS_ROUGHNESS } from "./HUMAN_GLOSS_ROUGHNESS";
import { HUMAN_SKIN_DIFFUSION } from "./HUMAN_SKIN_DIFFUSION";
import type { IHumanCanalLight } from "./IHumanCanalLight";
import type { IHumanEyeGlobe } from "./IHumanEyeGlobe";
import type { IHumanEyeLook } from "./IHumanEyeLook";
import type { IHumanFaceGloss } from "./IHumanFaceGloss";
import type { IHumanHandCreases } from "./IHumanHandCreases";
import type { IHumanLipTexels } from "./IHumanLipTexels";
import type { IHumanNailTexels } from "./IHumanNailTexels";
import type { IHumanPaintLayers } from "./IHumanPaintLayers";
import type { IHumanPaintRevision } from "./IHumanPaintRevision";
import type { IHumanPoreTexels } from "./IHumanPoreTexels";
import type { IHumanSkinMarkTint } from "./IHumanSkinMarkTint";
import type { IHumanSkinPaint } from "./IHumanSkinPaint";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";
import type { IHumanSkinSites } from "./IHumanSkinSites";
import type { IHumanSkinTexelRow } from "./IHumanSkinTexelRow";
import type { IHumanSkinTone } from "./IHumanSkinTone";
import type { IHumanTexturePaint } from "./IHumanTexturePaint";
import { bakeHumanEyeGloss } from "./bakeHumanEyeGloss";
import { bakeHumanIris } from "./bakeHumanIris";
import { bakeHumanNailGloss } from "./bakeHumanNailGloss";
import { bakeHumanSkinMarks } from "./bakeHumanSkinMarks";
import { bakeHumanSkinRelief } from "./bakeHumanSkinRelief";
import { creaseHumanHands } from "./creaseHumanHands";
import { deriveHumanSeed } from "./deriveHumanSeed";
import { fadeHumanSclera } from "./fadeHumanSclera";
import { findHumanConjunctiva } from "./findHumanConjunctiva";
import { furrowHumanLips } from "./furrowHumanLips";
import { layHumanSkinTone } from "./layHumanSkinTone";
import { liftHumanSkinTone } from "./liftHumanSkinTone";
import { locateHumanFingerJoints } from "./locateHumanFingerJoints";
import { measureHumanConjunctiva } from "./measureHumanConjunctiva";
import { prepareHumanLipTexels } from "./prepareHumanLipTexels";
import { prepareHumanNailTexels } from "./prepareHumanNailTexels";
import { prepareHumanReliefRows } from "./prepareHumanReliefRows";
import { prepareHumanSkinAppearance } from "./prepareHumanSkinAppearance";
import { prepareHumanSkinMarkTints } from "./prepareHumanSkinMarkTints";
import { prepareHumanSkinPaint } from "./prepareHumanSkinPaint";
import { prepareHumanSkinRegions } from "./prepareHumanSkinRegions";
import { prepareHumanSkinTexelRow } from "./prepareHumanSkinTexelRow";
import { resolveHumanEye } from "./resolveHumanEye";
import { sampleHumanSclera } from "./sampleHumanSclera";
import { settleHumanSkinFinish } from "./settleHumanSkinFinish";
import { readHumanCanals } from "./readHumanCanals";
import { shadeHumanCanals } from "./shadeHumanCanals";
import { tintHumanSclera } from "./tintHumanSclera";
import { unwrapHumanGlobe } from "./unwrapHumanGlobe";
import { weighHumanFaceGloss } from "./weighHumanFaceGloss";
import { weighHumanLidGrain } from "./weighHumanLidGrain";
import { weighHumanLidMargins } from "./weighHumanLidMargins";
import { weighHumanSkinPlaces } from "./weighHumanSkinPlaces";
import { weighHumanSkinSites } from "./weighHumanSkinSites";

/**
 * Prepare the authored skin and irises without expanding the bound body.
 *
 * Pigment and regional tone stay vertex colours, so later colour layers still
 * read them there. Images carry only what is finer than a vertex: the relief of
 * pores and wrinkles as a normal map, marks and the shade of the pores as a
 * multiplier over the tone, and
 * the gloss of lips, nails, pores and corneas. The grain of the body is a repeating tile, whose
 * detail an image over the whole skin cannot hold. Neither a colour nor a gloss holds the
 * shade of the figure's own form, which changes with every pose and belongs to the light.
 * The images of
 * the skin are laid out by one unwrapping of the rest surface, where the face, the
 * lips, the nails and the creases of the hands take the finer texel. They follow the skin through every pose and under every
 * light. The wall behind the lids has charts of its own and continues the corners
 * of the eyeball as conjunctiva. Each eye has an image and a material of its own. Two that are
 * stated alike, their seeds too, share one image, turned between them. An omitted finish draws no image and splits no vertex, and omitted
 * pigmentation keeps the prepared tone and globes.
 *
 * The prepared skin is not written. Only the body's vertices change number, and
 * `sources` maps them back. Triangle order, poses and contact stay the same.
 *
 * A pigment-only edit refreshes pigment-derived image IDs and propagates vascular
 * and redness changes across both scleras and the shared lid color. With unchanged grain
 * and chart layout, an oiliness-only edit rebuilds the specular intensity
 * texture and reuses the previous roughness map.
 *
 * @param prepared The immutable prepared skin.
 * @param author Authored pigmentation and finish, and the head whose eyeballs were measured.
 * @param size Image edge in pixels. Omitted, the smallest power of two that shows the face
 *   at `TEXEL`, so a smaller person takes a smaller image. Stated, the texel grows as the
 *   edge shrinks. An image too small for the face is drawn at twice the edge or more, and
 *   named.
 * @param previous Layers whose inputs still match on the same prepared generation.
 * @param grain Read the immutable fields of a seed from the compiler session.
 */
export function paintHumanTexture(
  prepared: Pick<
    IAutoMovieHumanPreparedSkin,
    "bodyMesh" | "coordinates" | "eyeMeshes" | "model" | "mouth" | "owners" | "restBones" | "revision" | "stationSpans"
  > & { readonly surfaceNet?: IHumanSurfaceNet },
  author: {
    appearance?: { skin?: IAutoMovieHumanSkinAppearance };
    pigmentation?: IAutoMovieHumanPigmentation;
    head?: IHumanEyeGlobeSource;
  },
  size?: number,
  previous?: IHumanPaintRevision,
  grain?: typeof drawHumanSkinGrain,
): IHumanTexturePaint {
  const settled: ReturnType<typeof settleHumanSkinFinish> =
    settleHumanSkinFinish(author.pigmentation, author.appearance?.skin);
  const { pigmentation }: typeof settled = settled;
  // A person who states no seed has the one of this skin.
  const pattern: number = settled.finish?.seed ??
    deriveHumanSeed(prepared.revision);
  const finish: IAutoMovieHumanSkinAppearance | undefined = settled.finish &&
    { ...settled.finish, seed: pattern };
  const findings: IHumanAppearanceFinding[] = [...settled.findings];
  const regions: IHumanSkinRegions | undefined = finish &&
    prepareHumanSkinRegions(prepared);
  const read: ReturnType<typeof prepareHumanSkinAppearance> =
    prepareHumanSkinAppearance(
      // The eyes receive images below and need no per-vertex iris paint.
      { ...prepared, eyeMeshes: [] },
      undefined,
      finish !== undefined,
      undefined,
      undefined,
      regions,
    );
  const paint: IHumanSkinPaint | undefined = read(pigmentation, finish);
  for (const name of paint?.missing ?? [])
    findings.push({
      path: `skin.${name}`,
      reason: "This skin has no landmarks for it, and the rest is drawn.",
    });
  const { bodyMesh, model }: typeof prepared = prepared;
  // The conjunctiva goes on from the eyeball and takes the colour of its corners.
  const hasLids: boolean = prepared.owners.some((owner: string): boolean => HUMAN_LID_OWNERS.has(owner));
  const hasEyePocket: boolean = prepared.owners.some((owner: string): boolean => HUMAN_EYE_POCKET_OWNERS.has(owner));
  const looks: readonly IDrawnEye[] = pigmentation === undefined ||
    (prepared.eyeMeshes.length === 0 && (finish === undefined || (!hasEyePocket && !hasLids)))
    ? []
    : drawEyes(pigmentation, pattern, {
        left: resolveHumanEyeGlobe(author.head?.face?.eyeGlobe?.left),
        right: resolveHumanEyeGlobe(author.head?.face?.eyeGlobe?.right),
      });
  // One skin lies behind the lids of both eyes, so it takes the mean of their corners.
  const priorWall: readonly number[] | undefined = previous?.sclera && looks.length ? previous.paint.wall : undefined;
  const corners: readonly (readonly number[])[] = priorWall ? [] : looks.map(
    ({ globe, scale, size, tissue }: IDrawnEye): readonly number[] =>
      measureHumanConjunctiva(
        tissue(),
        size,
        scale,
        globe.radial / globe.limbusRadius,
      ),
  );
  const wall: readonly number[] | null = priorWall ?? (corners.length === 0
    ? null
    : [0, 1, 2].map((c: number): number =>
        corners.reduce((sum: number, corner: readonly number[]): number => sum + corner[c]!, 0) / corners.length));
  const ownTone: IHumanSkinTone | null = paint?.tone ?? null;
  let conjunctiva: [number, number, number] | null = null;
  if (finish !== undefined && wall !== null) {
    const meanEquator: number =
      looks.reduce((sum: number, { globe }: IDrawnEye): number => sum + globe.radial / globe.limbusRadius, 0) /
      looks.length;
    conjunctiva = [0, 0, 0];
    sampleHumanSclera(
      CONJUNCTIVA_CORNER_RADIUS,
      0,
      meanEquator,
      rgb(material(model, EYE)),
      wall,
      conjunctiva,
    );
  }
  const tone: ReturnType<typeof layHumanSkinTone> = layHumanSkinTone(
    bodyMesh,
    rgb(material(model, "human.skin")),
    paint,
    conjunctiva && {
      color: conjunctiva,
      prepared,
      lipRatio: ownTone === null
        ? null
        : [
            ownTone.regions.lip!.rgb[0] / ownTone.skin.rgb[0],
            ownTone.regions.lip!.rgb[1] / ownTone.skin.rgb[1],
            ownTone.regions.lip!.rgb[2] / ownTone.skin.rgb[2],
          ],
    },
  );
  const images: IAutoMovieImage[] = [...(model.images ?? [])];

  /**
   * Carry one RGB or grey-alpha image. Its id digests everything it was drawn from, so equal
   * images share an id and no authored value or shape shows in a published file.
   */
  function carry(
    kind: string, source: Uint8Array | (() => Uint8Array) | IAutoMovieImage, edge: number,
    colorSpace: "srgb" | "linear", tokens: readonly string[],
  ): IAutoMovieTextureReference {
    const id: string = `human.${kind}.${AutoMovieGeometryRandom.deriveSeed(
      prepared.revision, kind, String(edge), ...tokens,
    )}`;
    if (images.every((image: IAutoMovieImage): boolean => image.id !== id)) {
      const retained: IAutoMovieImage | undefined =
        (kind === "film" || (kind === "iris" && previous?.eyes))
          ? previous?.paint.images?.find((image: IAutoMovieImage): boolean => image.id === id)
          : undefined;
      // The published marks id includes the complete pigmentation, even if
      // only an iris changed. Keep the encoded bytes under the current id.
      if ("id" in source) images.push(source.id === id ? source : { ...source, id });
      else if (retained) images.push(retained);
      else {
        const pixels: Uint8Array = typeof source === "function"
          ? source()
          : source;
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
      }
    }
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
        colors: Array.from(tone.factors),
        base: tone.base,
        skin: {},
        edge: size ?? 0,
      }
    : drawSkin(
        prepared,
        finish,
        regions!,
        pigmentation,
        ownTone,
        conjunctiva,
        tone,
        paint,
        (change: IHumanSkinPigmentChange): IHumanSkinPaint => read(pigmentation, finish, change)!,
        paint?.roughness ?? material(model, "human.skin").roughness,
        size,
        carry,
        findings,
        images,
        previous?.paint.layout ? previous : undefined,
        grain,
      );
  if (size !== undefined && drawn.edge !== size)
    findings.push({
      path: "size",
      reason: `An image of ${size} pixels does not hold the skin, and one of ${drawn.edge} is drawn.`,
    });
  const irises: (Pick<IDrawnEye, "id"> & Readonly<Record<"image" | "film", IAutoMovieTextureReference>>)[] = [];
  if (looks.length > 0 && prepared.eyeMeshes.length > 0) {
    const sclera: [number, number, number] = rgb(material(model, EYE));
    for (const { id, globe, look, scale, size: edge, tissue } of looks)
      irises.push({
        id,
        // Both corners have been measured. Each eye can now fade its own tissue in place.
        image: carry("iris", () => bakeHumanIris(
          look, sclera, edge, globe, fadeHumanSclera(tissue(), edge, scale, globe.radial / globe.limbusRadius, wall!, true),
        ), edge, "srgb", [
          JSON.stringify(look), JSON.stringify(wall), ...[...sclera, globe.radial, globe.limbusRadius, globe.pupilRadius].map(String),
        ]),
        // The gloss of the eye has no detail, and half the edge holds it.
        film: carry("film", () => bakeHumanEyeGloss(edge / 2, globe), edge / 2, "linear", [globe.radial, globe.limbusRadius].map(String)),
      });
  }
  return {
    colors: drawn.colors,
    ...(wall && { wall }),
    ...(drawn.layout && { layout: drawn.layout }),
    images,
    parts: model.parts.map((
      part: IAutoMovieModelPart,
    ): IAutoMovieModelPart => {
      const eye: IAutoMovieHumanPreparedSkinEye | undefined = irises.length === 0
        ? undefined
        : prepared.eyeMeshes.find(
            (entry: IAutoMovieHumanPreparedSkinEye): boolean => entry.name === part.id,
          );
      if (eye === undefined) return part;
      const left: boolean = HUMAN_JOINT_TABLE.get(eye.bone)?.side === "left";
      return {
        ...part,
        material: left ? irises.at(-1)!.id : irises[0]!.id,
        geometry: { type: "mesh", mesh: layGlobe(eye, left && irises.length === 1 ? Math.PI / 2 : 0) },
      };
    }).filter((part, i) => part !== model.parts[i]),
    materials: model.materials.flatMap((
      entry: IAutoMovieMaterial,
    ): IAutoMovieMaterial | IAutoMovieMaterial[] => {
      if (entry.id === "human.skin")
        return {
          ...entry,
          baseColor: { r: drawn.base[0], g: drawn.base[1], b: drawn.base[2], a: entry.baseColor.a, hex: null },
          roughness: paint?.roughness ?? entry.roughness,
          ...(typeof paint?.specularIntensity === "number" ? { specularIntensity: paint.specularIntensity } : {}),
          ...(typeof paint?.ior === "number" ? { ior: paint.ior } : {}),
          ...drawn.skin,
        };
      if (entry.id === EYE && irises.length > 0)
        return irises.map((
          { id, film, image }: (typeof irises)[number],
        ): IAutoMovieMaterial => ({
          ...entry,
          id,
          name: id,
          baseColor: { r: 1, g: 1, b: 1, a: entry.baseColor.a, hex: null },
          ior: CORNEA_IOR,
          specularIntensity: 1,
          baseColorTexture: image,
          roughness: HUMAN_GLOSS_ROUGHNESS.sclera,
          metallicRoughnessTexture: film,
          // Were the eyeball opaque, the light of the lids would brighten the wall behind them
          // alone. In white tissue no blood absorbs the green and the blue, so no colour goes
          // farther than another, and a shade on the eye has no red border.
          subsurfaceRadius: {
            r: HUMAN_SKIN_DIFFUSION.g, g: HUMAN_SKIN_DIFFUSION.g, b: HUMAN_SKIN_DIFFUSION.g,
          },
        }));
      return entry;
    }),
    clipped: paint?.clipped ?? 0,
    findings,
  };
}

/** Material of the eyeballs in the prepared model. */
const EYE: string = "human.eye";

/** One look of the eyes with its material and the tissue of its white. */
interface IDrawnEye {
  readonly id: string;
  readonly look: IHumanEyeLook;
  readonly globe: IHumanEyeGlobe.IDimensions;
  /** Edge of the image, pixels. */
  readonly size: number;
  /** Radii of the iris that one pixel spans. */
  readonly scale: number;
  tissue(): Float32Array;
}

/** The right eye and then the left one, or a single look that both share. */
function drawEyes(
  pigmentation: IAutoMovieHumanPigmentation,
  seed: number,
  globes: IAutoMovieHumanPair<IHumanEyeGlobe.IDimensions>,
): readonly IDrawnEye[] {
  const [right, left]: readonly [IHumanEyeLook, IHumanEyeLook] = [
    resolveHumanEye(pigmentation, "right", seed),
    resolveHumanEye(pigmentation, "left", seed),
  ];
  const draw = (
    id: string,
    look: IHumanEyeLook,
    globe: IHumanEyeGlobe.IDimensions,
  ): IDrawnEye => {
    const size: number = fitEdge(
      globe.radial / HUMAN_GLOBE_FRONT / IRIS_TEXEL_MM,
    );
    const scale: number = globe.radial /
      globe.limbusRadius /
      (HUMAN_GLOBE_FRONT *
      size);
    let tissue: Float32Array | undefined;
    return {
      id,
      look,
      globe,
      size,
      scale,
      tissue(): Float32Array {
        if (tissue === undefined) {
          const equator: number = globe.radial / globe.limbusRadius;
          const aa: number = scale > 1e-5 ? scale : 1e-5;
          // Inside the iris (`r <= 1 - aa`) sclera is fully covered by the iris;
          // at or beyond the equator (`r >= equator`) `fadeHumanSclera` overwrites
          // the tissue with the conjunctival wall colour.
          tissue = tintHumanSclera(size, scale, look.seed, look.pattern, [
            Math.max(0, 1 - 2 * aa),
            equator * (1 + 1e-6),
          ]);
        }
        return tissue;
      },
    };
  };
  return JSON.stringify([right, globes.right]) === JSON.stringify([left, globes.left])
    ? [draw(EYE, right, globes.right)]
    : [draw(EYE, right, globes.right), draw(`${EYE}.left`, left, globes.left)];
}

/** The body's drawn form: its mesh, vertex map and bound images. */
interface IDrawn {
  readonly colors: IAutoMovieMesh["colors"];
  readonly layout?: IHumanTexturePaint["layout"];
  /** Material base under the vertex colours and the image. */
  readonly base: readonly [number, number, number];
  /** Edge of the skin's images, pixels. */
  readonly edge: number;
  readonly skin: Partial<Pick<
    IAutoMovieMaterial,
    | "baseColorTexture"
    | "detailNormalTexture"
    | "metallicRoughnessTexture"
    | "normalTexture"
    | "roughness"
    | "specularIntensity"
    | "specularIntensityTexture"
    | "subsurfaceRadius"
  >>;
}

/** ESTIMATE: texel on the face, metres. A mean pore spans two of them. */
const TEXEL: number = 0.00016;

/** ESTIMATE: texel of the body over the one of the face, as a figure is seen whole. */
const BODY: number = 4;

/** ESTIMATE: share of an image that charts cover beside the room lost between them. */
const PACKED: number = 0.6;

/** Diameter of a mean pore, metres. A texel wider than one draws none. */
const PORE: number = Math.sqrt(HUMAN_PORE.areaMm2 / Math.PI) / 500;

/**
 * Index of refraction of the corneal epithelium and tear-film interface.
 *
 * @reference Patel, Marshall and Fitzke 1995, "Refractive index of the human corneal epithelium and stroma".
 */
const CORNEA_IOR: number = 1.376;

/** ESTIMATE: scleral corner radius in iris radii where the globe meets the conjunctival wall behind the lids. */
const CONJUNCTIVA_CORNER_RADIUS: number = 1.95;

/** Widest texel of the eye's image, millimetres: a fine vessel of the white. ESTIMATE. */
const IRIS_TEXEL_MM: number = 0.03;

/** The smallest power of two that is not less, pixels. */
function fitEdge(pixels: number): number {
  let edge: number = 1;
  while (edge < pixels) edge *= 2;
  return edge;
}

/**
 * Light that is left on the wall behind the lids, which stand over it in every pose.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the shade that its shell lays over an eye beside the lids
 */
const SHADED: number = 0.5;

/** Edge of an image that shows the marked triangles at `TEXEL` and the others at `BODY` of them. */
function fitSkin(
  positions: ArrayLike<number>,
  corners: ArrayLike<number>,
  fine: ArrayLike<number>,
): number {
  let area: number = 0;
  for (let i: number = 0; i < corners.length; i += 3) {
    const [a, b, c]: [number, number, number] = [
      3 * corners[i]!,
      3 * corners[i + 1]!,
      3 * corners[i + 2]!,
    ];
    const [ux, uy, uz]: [number, number, number] =
      [
        positions[b]! - positions[a]!,
        positions[b + 1]! - positions[a + 1]!,
        positions[b + 2]! - positions[a + 2]!,
      ];
    const [vx, vy, vz]: [number, number, number] =
      [
        positions[c]! - positions[a]!,
        positions[c + 1]! - positions[a + 1]!,
        positions[c + 2]! - positions[a + 2]!,
      ];
    area +=
      AutoMovieGeometryMath.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2 / (fine[i / 3]! > 0 ? 1 : BODY * BODY);
  }
  return fitEdge(Math.sqrt(area / PACKED) / TEXEL);
}

/**
 * Depth of a whole crease of a hand, metres.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the depth of a fold over the joint of a finger
 */
const CREASE: number = 0.0011;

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

/** A globe laid on the iris image under a turn, which takes the place of its own vertex colours. */
function layGlobe(
  eye: IAutoMovieHumanPreparedSkinEye,
  turn: number,
): IAutoMovieMesh {
  const positions: ArrayLike<number> = eye.mesh.positions;
  const uvs: Float32Array = unwrapHumanGlobe(positions, turn);
  const out: IAutoMovieMesh = copyPreparedMesh(eye.mesh);
  out.uvs = Array.from(uvs);
  return out;
}

/** Unwrap the body, bake its images and colour the rows of its charts. */
function drawSkin(
  prepared: Parameters<typeof paintHumanTexture>[0],
  finish: IAutoMovieHumanSkinAppearance,
  regions: IHumanSkinRegions,
  pigmentation: IAutoMovieHumanPigmentation | undefined,
  own: IHumanSkinTone | null,
  conjunctiva: readonly number[] | null,
  tone: ReturnType<typeof layHumanSkinTone>,
  paint: IHumanSkinPaint | undefined,
  cover: (change: IHumanSkinPigmentChange) => IHumanSkinPaint,
  roughness: number,
  asked: number | undefined,
  carry: (
    kind: string, pixels: Uint8Array | IAutoMovieImage, edge: number, colorSpace: "srgb" | "linear", tokens: readonly string[],
  ) => IAutoMovieTextureReference,
  findings: IHumanAppearanceFinding[],
  images: IAutoMovieImage[],
  previous?: IHumanPaintRevision,
  readGrain?: typeof drawHumanSkinGrain,
): IDrawn {
  const mesh: IAutoMovieMesh = prepared.bodyMesh;
  const positions: number[] | Float32Array = mesh.positions;
  const normals: ArrayLike<number> | null = mesh.normals;
  const corners: ArrayLike<number> | null = mesh.indices;
  if (corners === null || normals === null)
    throw new Error("Textured skin needs an indexed surface with normals.");
  const seed: number = finish.seed ?? 0;
  const face: IHumanFaceLandmarks | null = locateHumanFaceLandmarks(prepared);
  const lips: IHumanLipTexels | null = regions.vermilion &&
    prepareHumanLipTexels(regions.vermilion, positions, corners, prepared.coordinates, furrowHumanLips(seed));
  const nails: IHumanNailTexels | null = own &&
    prepareHumanNailTexels(regions, corners, prepared.coordinates, own, tone.factors);
  const hasLids: boolean = prepared.owners.some((owner: string): boolean => HUMAN_LID_OWNERS.has(owner));
  const hasEyePocket: boolean = prepared.owners.some((owner: string): boolean => HUMAN_EYE_POCKET_OWNERS.has(owner));
  const canals = readHumanCanals(prepared);
  const wall: Uint8Array = hasEyePocket
    ? findHumanConjunctiva(prepared, positions, corners)
    : new Uint8Array(corners.length / 3);
  const hasWall: boolean = hasEyePocket && wall.some((v: number): boolean => v === 1);
  let cachedSites: IHumanSkinSites | undefined;
  const readSites = (): IHumanSkinSites =>
    (cachedSites ??= weighHumanSkinSites(prepared, regions, face));
  const closed: Uint8Array | undefined =
    finish.marks === undefined && finish.paint === undefined
      ? undefined
      : closeTriangles(canals, regions, wall, corners, positions.length / 3);
  let places: ReturnType<typeof weighHumanSkinPlaces> | undefined;
  const layers: readonly IHumanSkinMarkLayer[] = finish.marks === undefined
    ? []
    : listHumanSkinMarkLayers(
        finish,
        (shares: IAutoMovieHumanSkinSites): Float32Array =>
          (places ??= weighHumanSkinPlaces(prepared, readSites(), face))(shares),
        (
          placed: readonly IAutoMovieHumanPlacedSkinMark[], diameterMm: number, path: string,
        ): readonly IHumanPlacedSkinMark[] =>
          castHumanSkinMarks(
            { positions, corners, bones: prepared.restBones, closed: closed! },
            placed,
            diameterMm,
            (mark: number, reason: string): void => {
              findings.push({
                path: `${path}[${mark}]`,
                reason: `${reason} The mark is left out.`,
              });
            },
          ),
        closed,
      );
  const needGloss: boolean =
    face !== null || lips !== null || regions.nail.vertices.length > 0 || hasLids;
  const needAtlas: boolean =
    face !== null ||
    needGloss ||
    lips !== null ||
    nails !== null ||
    layers.length > 0 ||
    finish.paint !== undefined ||
    hasWall;
  if (!needAtlas) {
    let colors: Float32Array = tone.factors;
    if (canals) {
      const canal: IHumanCanalLight = shadeHumanCanals(positions, corners, canals);
      colors = new Float32Array(tone.factors.length);
      for (let i: number = 0; i < colors.length; ++i)
        colors[i] = tone.factors[i]! * canal.colors[i]!;
    }
    return {
      colors,
      base: tone.base,
      skin: { subsurfaceRadius: HUMAN_SKIN_DIFFUSION },
      edge: asked ?? 0,
    };
  }
  // The wall behind the lids lies within the face and has neither pores nor lines.
  const active: Uint8Array = new Uint8Array(corners.length / 3);
  if (face !== null) {
    const sites: IHumanSkinSites = readSites();
    for (let i: number = 0; i < corners.length; ++i)
      if (sites.face[corners[i]!]! > 0 && wall[(i / 3) | 0] === 0)
        active[(i / 3) | 0] = 1;
  }
  const creases: IHumanHandCreases | null = face && creaseHumanHands(
    prepared.restBones,
    locateHumanFingerJoints(prepared.restBones),
  );
  const vertexCount: number = positions.length / 3;
  const creasePoint: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
  const creaseNormal: { x: number; y: number; z: number } = {
    x: 0,
    y: 0,
    z: 0,
  };
  let creased: Uint8Array = active;
  if (creases) {
    const folding: Uint8Array = new Uint8Array(vertexCount);
    for (let v: number = 0; v < vertexCount; ++v) {
      const o: number = 3 * v;
      creasePoint.x = positions[o]!;
      creasePoint.y = positions[o + 1]!;
      creasePoint.z = positions[o + 2]!;
      creaseNormal.x = normals[o]!;
      creaseNormal.y = normals[o + 1]!;
      creaseNormal.z = normals[o + 2]!;
      folding[v] = Number(creases.near(creasePoint, creaseNormal));
    }
    creased = active.map((fine: number, t: number): number =>
      fine === 1
        ? 0
        : folding[corners[3 * t]!]! | folding[corners[3 * t + 1]!]! | folding[corners[3 * t + 2]!]!,
    );
  }
  // The furrows of the lips and the creases of the hands are drawn beside the lines and the grain of the face.
  const shaped: Uint8Array = active.map((fine: number, t: number): number =>
    wall[t] === 1 ? 0 : fine | creased[t]! | (lips?.triangles[t] ?? 0),
  );
  // Chart membership depends on the rest surface and the presence of nail
  // colour. Neither changes within this sequence of paint revisions.
  const layout = previous?.paint.layout;
  let unwrap: IHumanSkinUnwrap;
  let texel: number;
  if (layout) {
    unwrap = layout;
    texel = layout.texel;
  } else {
    // The lips, creases and free edges of nails need the finer texel.
    const groups: Uint8Array = active.map((fine: number, t: number): number =>
      wall[t] === 1
        ? 2
        : fine | creased[t]! | (lips?.triangles[t] ?? 0) | (nails?.triangles[t] ?? 0),
    );
    const fitting: number = fitSkin(positions, corners, groups);
    const size: number = asked ?? fitting;
    texel = (TEXEL * fitting) / size;
    unwrap = unwrapHumanSkin(
      positions,
      corners,
      AutoMovieGeometryMath.resolveMeshPhysicalVertices({
        positions, physicalVertices: mesh.physicalVertices,
      }).vertices,
      groups,
      size,
      texel,
    );
  }
  let raster: Int32Array | undefined;
  function owners(): Int32Array {
    raster ??= rasterizeHumanSkinTexels(unwrap);
    return raster;
  }
  const skin: {
    baseColorTexture?: IAutoMovieTextureReference;
    detailNormalTexture?: IAutoMovieTextureReference;
    metallicRoughnessTexture?: IAutoMovieTextureReference;
    normalTexture?: IAutoMovieTextureReference;
    roughness?: number;
    specularIntensity?: number;
    specularIntensityTexture?: IAutoMovieTextureReference;
    subsurfaceRadius: IAutoMovieMaterial["subsurfaceRadius"];
  } = { subsurfaceRadius: HUMAN_SKIN_DIFFUSION };
  const prior: IAutoMovieMaterial | undefined = previous?.paint.materials.find(
    ({ id }: IAutoMovieMaterial): boolean => id === "human.skin",
  );
  function priorImage(binding: IAutoMovieMaterial["normalTexture"]): {
    binding: IAutoMovieTextureReference;
    image: IAutoMovieImage;
  } {
    if (!binding || typeof binding === "string") throw new Error("Missing painted texture binding.");
    const image: IAutoMovieImage | undefined = previous?.paint.images?.find(
      ({ id }: IAutoMovieImage): boolean => id === binding.asset,
    );
    if (!image) throw new Error("Missing painted texture image.");
    return { binding, image };
  }
  function retain(binding: IAutoMovieMaterial["normalTexture"]): IAutoMovieTextureReference {
    const { image, binding: reference } = priorImage(binding);
    if (!images.some(({ id }: IAutoMovieImage): boolean => id === image.id)) images.push(image);
    return reference;
  }

  // The usual pores stand at half of the authored share.
  const grown: number = (finish.pores ?? 0.5) / 0.5;
  // A disc of one texel's area on the chart each triangle lies in.
  const filterRadiusMm: Float64Array | undefined = layers.length || finish.paint?.patterns?.length
    ? Float64Array.from(unwrap.charts.chart, (chart: number): number =>
        1000 / (unwrap.density[chart]! * Math.sqrt(Math.PI)))
    : undefined;
  const { ink, relief }: IHumanPaintLayers = finish.paint === undefined
    ? {}
    : prepareHumanSkinPaint(
        finish.paint,
        {
          positions,
          normals,
          indices: corners,
          coordinates: prepared.coordinates,
          owners: prepared.owners,
          closed: closed!,
          filterRadiusMm: filterRadiusMm ?? [],
        },
        tone,
        conjunctiva === null ? null : wall,
        findings,
      );
  const marks: IHumanSkinMarks = prepareHumanSkinMarks({
    positions,
    indices: corners,
    ...(mesh.physicalVertices === undefined ? {} : { physicalVertices: mesh.physicalVertices }),
    coordinates: prepared.coordinates,
    owners: prepared.owners,
    fields: layers,
    filterRadiusMm: filterRadiusMm ?? 0,
  });

  // Mucosa has neither pores nor lines.
  const across = (
    values: Float32Array,
  ): (
    triangle: number,
    weights: readonly [number, number, number],
  ) => number =>
    (triangle: number, weights: readonly [number, number, number]): number => {
      const base: number = 3 * triangle;
      const sum: number =
        weights[0] * values[corners[base]!]! +
        weights[1] * values[corners[base + 1]!]! +
        weights[2] * values[corners[base + 2]!]!;
      return sum > 0 ? sum : 0;
    };

  let compressionActive: boolean = false;
  let pores: IHumanPoreTexels | null = null;
  // Height of the lines, the grain and the pores of the face.
  let facial: ((
    point: readonly number[], normal: readonly number[], triangle: number, weights: readonly [number, number, number],
  ) => number) | null = null;
  if (face !== null && creases !== null) {
    const lined: ReturnType<typeof across> = across(weighHumanLidGrain(prepared));
    const micro: IHumanMicroRelief = prepareHumanMicroRelief(
      texel,
      grown === 0 ? null : seed,
      readGrain,
    );
    // The charts of the body share one density. The finer ones of the face hold
    // the grain themselves, and the tile shrinks below what is seen there.
    const coarse: number = unwrap.density.reduce(
      (least: number, value: number): number => Math.min(least, value),
      Infinity,
    );
    const turns: number = unwrap.size / (coarse * micro.tile.edge);
    skin.detailNormalTexture = previous?.grain ? retain(prior?.detailNormalTexture) : {
      ...carry(
        "grain", micro.tile.draw(grown * HUMAN_SKIN_GRAIN.bodyMm / 1000), micro.tile.size, "linear", [String(seed), String(grown)],
      ),
      transform: { offset: { x: 0, y: 0 }, scale: { x: turns, y: turns }, rotationDeg: 0 },
      sampler: { wrapS: "repeat", wrapT: "repeat", minFilter: "linearMipmapLinear", magFilter: "linear" },
    };
    const grain: number = (grown * HUMAN_SKIN_GRAIN.faceMm) / 1000;
    const porePoint: [number, number, number] = [0, 0, 0];
    const poreNormal: [number, number, number] = [0, 0, 0];
    pores = {
      triangles: grown === 0 ? creased : active.map((
        fine: number,
        t: number,
      ): number => fine | creased[t]!),
      depth(triangle, weights, vermilion): number {
        const base: number = 3 * triangle;
        const a3: number = 3 * corners[base]!;
        const b3: number = 3 * corners[base + 1]!;
        const c3: number = 3 * corners[base + 2]!;
        const w0: number = weights[0];
        const w1: number = weights[1];
        const w2: number = weights[2];
        const n0: number = w0 > 0 ? w0 : 0;
        const n1: number = w1 > 0 ? w1 : 0;
        const n2: number = w2 > 0 ? w2 : 0;
        const px: number = w0 * positions[a3]! + w1 * positions[b3]! + w2 * positions[c3]!;
        const py: number = w0 * positions[a3 + 1]! + w1 * positions[b3 + 1]! + w2 * positions[c3 + 1]!;
        const pz: number = w0 * positions[a3 + 2]! + w1 * positions[b3 + 2]! + w2 * positions[c3 + 2]!;
        let nx: number = n0 * normals[a3]! + n1 * normals[b3]! + n2 * normals[c3]!;
        let ny: number = n0 * normals[a3 + 1]! + n1 * normals[b3 + 1]! + n2 * normals[c3 + 1]!;
        let nz: number = n0 * normals[a3 + 2]! + n1 * normals[b3 + 2]! + n2 * normals[c3 + 2]!;
        const length: number = AutoMovieGeometryMath.hypot(nx, ny, nz);
        if (length === 0) return 0;
        nx /= length;
        ny /= length;
        nz /= length;
        if (creased[triangle] === 1) {
          creasePoint.x = px;
          creasePoint.y = py;
          creasePoint.z = pz;
          creaseNormal.x = nx;
          creaseNormal.y = ny;
          creaseNormal.z = nz;
          return creases.depth(creasePoint, creaseNormal);
        }
        porePoint[0] = px;
        porePoint[1] = py;
        porePoint[2] = pz;
        poreNormal[0] = nx;
        poreNormal[1] = ny;
        poreNormal[2] = nz;
        return grown * HUMAN_SKIN_GRAIN.hollow * (1 - vermilion) * lined(triangle, weights) *
          weighHumanFaceSkin(face, 1000 * py, nx) * micro.cavity(porePoint, poreNormal);
      },
    };
    if (!previous?.relief) {
      const compression: IHumanFaceCompression = measureHumanFaceCompression(
        positions,
        corners,
        mesh.targets,
      );
      compressionActive = compression.active;
      const poreScale: number = texel > PORE ? 0 : grown;
      const staticRelief: ReturnType<typeof prepareHumanSkinRelief> =
        prepareHumanSkinRelief(face, finish.wrinkles, seed, poreScale);
      const compressed: ReturnType<typeof prepareHumanCompressionWrinkles> =
        prepareHumanCompressionWrinkles(finish.wrinkles, seed, [face.axis + face.radius, face.eye[1] / 1000, 0]);
      const compAxis: [number, number, number] = [0, 0, 0];
      facial = (point, normal, triangle, weights): number => {
        // The finer texel holds the grain of the body itself, as in the face.
        if (creased[triangle] === 1) {
          creasePoint.x = point[0]!;
          creasePoint.y = point[1]!;
          creasePoint.z = point[2]!;
          creaseNormal.x = normal[0]!;
          creaseNormal.y = normal[1]!;
          creaseNormal.z = normal[2]!;
          return grown * HUMAN_SKIN_GRAIN.bodyMm / 1000 * micro.height(point, normal) -
            CREASE * creases.depth(creasePoint, creaseNormal);
        }
        const vermilion: number = lips?.triangles[triangle] === 1 ? lips.weigh(triangle, weights) : 0;
        const furrow: number = vermilion === 0 ? 0 : vermilion * lips!.detail(triangle, weights)[0];
        const faceWeight: number = weighHumanFaceSkin(face, 1000 * point[1]!, normal[0]!);
        const baseRelief: number = staticRelief(point[0]!, point[1]!, point[2]!, normal[0]!, vermilion);
        let crease: number = 0;
        if (compression.active && faceWeight > 0) {
          const base: number = 3 * triangle;
          const ia: number = corners[base]!;
          const ib: number = corners[base + 1]!;
          const ic: number = corners[base + 2]!;
          const w0: number = weights[0];
          const w1: number = weights[1];
          const w2: number = weights[2];
          const strain: number =
            w0 * compression.strain[ia]! +
              w1 * compression.strain[ib]! +
              w2 * compression.strain[ic]!;
          if (strain > 1e-4) {
            const a3: number = 3 * ia;
            const b3: number = 3 * ib;
            const c3: number = 3 * ic;
            const ax: number = compression.axis[a3]!;
            const ay: number = compression.axis[a3 + 1]!;
            const az: number = compression.axis[a3 + 2]!;
            const bx: number = compression.axis[b3]!;
            const by: number = compression.axis[b3 + 1]!;
            const bz: number = compression.axis[b3 + 2]!;
            const cx: number = compression.axis[c3]!;
            const cy: number = compression.axis[c3 + 1]!;
            const cz: number = compression.axis[c3 + 2]!;
            // Pick the first non-zero vertex axis as sign anchor so opposite eigenvectors do not
            // cancel even when vertex A itself is uncompressed (zero axis).
            let refX: number = ax;
            let refY: number = ay;
            let refZ: number = az;
            if (refX * refX + refY * refY + refZ * refZ <= 1e-12) {
              if (bx * bx + by * by + bz * bz > 1e-12) {
                refX = bx;
                refY = by;
                refZ = bz;
              } else {
                refX = cx;
                refY = cy;
                refZ = cz;
              }
            }
            const sa: number = refX * ax + refY * ay + refZ * az < 0 ? -w0 : w0;
            const sb: number = refX * bx + refY * by + refZ * bz < 0 ? -w1 : w1;
            const sc: number = refX * cx + refY * cy + refZ * cz < 0 ? -w2 : w2;
            compAxis[0] = sa * ax + sb * bx + sc * cx;
            compAxis[1] = sa * ay + sb * by + sc * cy;
            compAxis[2] = sa * az + sb * bz + sc * cz;
            crease = faceWeight * (1 - vermilion) *
              compressed(point, normal, strain, compAxis);
          }
        }
        const reliefHeight: number = baseRelief + crease;
        return furrow + lined(triangle, weights) * (reliefHeight +
          grain * (1 - vermilion) *
            faceWeight * micro.height(point, normal));
      };
    }
  }
  const { raised }: IHumanSkinMarks = marks;
  if (face !== null || raised !== null || relief) {
    const lines: typeof facial = facial;
    const cover: Float64Array = new Float64Array(layers.length);
    skin.normalTexture = previous?.relief ? retain(prior?.normalTexture) : carry("relief", bakeHumanSkinRelief(
      unwrap, prepareHumanReliefRows(unwrap.size), owners(), positions, normals,
      raised === null && !relief ? shaped : shaped.map((
        fine: number,
        t: number,
      ): number =>
        fine | (raised?.[t] ?? 0) | (relief?.triangles[t] ?? 0)),
      (point, normal, triangle, weights): number => {
        let height: number = lines !== null && shaped[triangle] === 1
          ? lines(point, normal, triangle, weights)
          : 0;
        if (raised !== null && raised[triangle] === 1) {
          marks.sample(triangle, weights[0], weights[1], weights[2], cover);
          for (let f: number = 0; f < layers.length; ++f)
            height += cover[f]! * layers[f]!.relief;
        }
        if (relief?.triangles[triangle])
          height += relief.height(triangle, weights);
        return height;
      },
    ), unwrap.size, "linear", [
      String(seed), String(finish.wrinkles),
      ...(compressionActive ? ["compressed-creases"] : []),
      ...(grown === 1 ? [] : [`p:${grown}`]),
      ...(raised === null ? [] : [JSON.stringify(finish.marks)]),
      ...(relief ? [relief.token] : []),
    ]);
  }

  const canal: IHumanCanalLight | null = canals
    ? shadeHumanCanals(positions, corners, canals)
    : null;
  // Without an authored pigment the lips keep the prepared colour.
  const red: Parameters<typeof bakeHumanSkinMarks>[4] = own === null || lips === null
    ? null
    : {
        ...lips,
        ratio: [0, 1, 2].map((c: number): number => own.regions.lip!.rgb[c]! / own.skin.rgb[c]!) as [number, number, number],
      };
  const { tints, most }: ReturnType<typeof prepareHumanSkinMarkTints> =
    prepareHumanSkinMarkTints(
      layers.map(({ ink }, i: number) => ({ ink, count: marks.tables[i]!.count })),
      pigmentation,
      paint,
      cover,
      tone.factors,
      corners,
    );
  const lift: [number, number, number] = [1, 1, 1];
  most.forEach((ratio: readonly [number, number, number], f: number): void => {
    if (marks.tables[f]!.count > 0)
      for (let c: number = 0; c < 3; ++c)
        lift[c] = lift[c]! * Math.max(1, ratio[c]!);
  });
  const lighter = red && Math.max(...red.ratio) > 1 && red.triangles.includes(1) ? red : null;
  const lifted: ReturnType<typeof liftHumanSkinTone> | null = ink || (lighter === null && Math.max(...lift) === 1)
    ? null
    : liftHumanSkinTone(
        tone.base,
        tone.factors,
        corners,
        lift,
        conjunctiva === null ? null : { color: conjunctiva, triangles: wall },
        lighter,
      );
  const needMarks: boolean =
    ink !== undefined ||
    marks.tables.some((table: IHumanSkinMarkTable): boolean => table.count > 0) ||
    red !== null ||
    nails !== null ||
    pores !== null;

  let gloss: ReturnType<typeof bakeHumanNailGloss> | undefined;
  let marksPixels: Uint8Array | undefined;
  if (needGloss && previous?.gloss) {
    skin.roughness = 1;
    skin.metallicRoughnessTexture = retain(prior?.metallicRoughnessTexture);
    skin.specularIntensity = 1;
    skin.specularIntensityTexture = retain(prior?.specularIntensityTexture);
  } else if (needGloss) {
    const wet: ReturnType<typeof across> = across(weighHumanLidMargins(prepared));
    const plate: Float32Array = new Float32Array(positions.length / 3);
    for (const { vertices, weights } of [regions.nail, regions.edge])
      for (let i: number = 0; i < vertices.length; ++i)
        plate[vertices[i]!] = plate[vertices[i]!]! + weights[i]!;
    // Oiliness is that of the body, and the material's roughness that of the cheek.
    const { body, cheek }: typeof HUMAN_FACE_GLOSS = HUMAN_FACE_GLOSS;
    // The cheek width is fixed for a finished skin. Only pore depth and the
    // chart layout can change the roughness while the bound surface is fixed.
    const bareRoughness: Float32Array | null = previous?.grain ? null : new Float32Array(plate.length);
    const oilStrength: Float32Array = new Float32Array(plate.length);
    for (let v: number = 0; v < plate.length; ++v) {
      const region: IHumanFaceGloss = face
        ? weighHumanFaceGloss(face, positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!, normals[3 * v]!)
        : body;
      if (bareRoughness) bareRoughness[v] = roughness * Math.sqrt(region.width / cheek.width);
      oilStrength[v] = (canal ? canal.gloss[v]! : 1) * Math.min(1, finish.oiliness * region.strength / body.strength);
    }
    if (needMarks && !previous?.marks) {
      // Share barycentrics, lip share and pore depth in row order via bounded O(size) scratch.
      const row: IHumanSkinTexelRow = prepareHumanSkinTexelRow(unwrap.size);
      const glossHollow: Parameters<typeof bakeHumanNailGloss>[6] = pores === null
        ? null
        : (triangle, weights, column): number => {
            if (pores.triangles[triangle] === 0) return 0;
            const vermilion: number = lips?.triangles[triangle] === 1
              ? row.readLip(column, triangle, weights, lips)
              : 0;
            return row.readPore(column, triangle, weights, vermilion, pores);
          };
      // The conjunctiva is wet, and a dry one would end the eyeball with an edge.
      const glossLip: Parameters<typeof bakeHumanNailGloss>[8] = (
        triangle,
        weights,
        column,
      ): number =>
        wall[triangle] === 1
          ? 1
          : lips?.triangles[triangle] === 1
            ? row.readLip(column, triangle, weights, lips)
            : wet(triangle, weights);
      let glossRow: ((y: number) => void) | undefined;
      let marksRow: ((y: number) => void) | undefined;
      gloss = bakeHumanNailGloss(
        unwrap, owners(), plate, bareRoughness, oilStrength, finish.oiliness,
        glossHollow, nails?.weigh ?? null, glossLip,
        row, (fn: (y: number) => void): void => { glossRow = fn; },
      );
      marksPixels = bakeHumanSkinMarks(
        unwrap, owners(), marks, tints, red, pores, lifted?.headroom ?? null, nails,
        row, (fn: (y: number) => void): void => { marksRow = fn; },
        ink,
      );
      for (let y: number = 0; y < unwrap.size; ++y) {
        row.reset();
        glossRow!(y);
        marksRow!(y);
      }
    } else {
      gloss = bakeHumanNailGloss(
        unwrap, owners(), plate, bareRoughness, oilStrength, finish.oiliness,
        pores === null
          ? null
          : (triangle, weights): number => pores.triangles[triangle] === 0
              ? 0
              : pores.depth(triangle, weights, lips?.triangles[triangle] === 1 ? lips.weigh(triangle, weights) : 0),
        nails?.weigh ?? null,
        (triangle, weights): number => wall[triangle] === 1
          ? 1
          : lips?.triangles[triangle] === 1
            ? lips.weigh(triangle, weights)
            : wet(triangle, weights),
      );
    }
    // An image can only lower a value, so it holds the whole one over a material of one.
    skin.roughness = 1;
    skin.metallicRoughnessTexture = gloss.roughness === null
      ? retain(prior?.metallicRoughnessTexture)
      : carry("nail", gloss.roughness, unwrap.size, "linear", [
          String(seed), String(roughness), ...(nails === null ? [] : ["nails"]), ...(grown === 1 ? [] : [`p:${grown}`]),
        ]);
    skin.specularIntensity = 1;
    skin.specularIntensityTexture = carry(
      "oil", gloss.strength, unwrap.size, "linear", [
        String(seed), String(finish.oiliness), ...(nails === null ? [] : ["nails"]), ...(grown === 1 ? [] : [`p:${grown}`]),
      ],
    );
  }
  if (needMarks)
    skin.baseColorTexture = carry(
      "marks",
      previous?.marks ? priorImage(prior?.baseColorTexture).image : marksPixels ?? bakeHumanSkinMarks(
        unwrap, owners(), marks, tints, red, pores, lifted?.headroom ?? null, nails, undefined, undefined, ink,
      ),
      unwrap.size,
      "srgb",
      [
        String(seed),
        red === null ? "none" : lighter === null ? "lip" : "lighter-lip",
        pores === null ? "none" : "pores",
        ...(nails === null ? [] : ["nails"]),
        ...(grown === 1 ? [] : [`p:${grown}`]),
        ...(finish.marks === undefined ? [] : [JSON.stringify(finish.marks)]),
        ...(ink ? [ink.token] : []),
        // The lips, the nails, the marks and the room for lighter ones follow every colour of the skin.
        ...(!ink && nails === null && red === null && lifted === null && tints.every((
          tint: IHumanSkinMarkTint,
        ): boolean => tint.local === null)
          ? []
          : [JSON.stringify([pigmentation, finish.flush, finish.eyeShade])]),
      ],
    );
  const base: readonly [number, number, number] = ink
    ? [1, 1, 1]
    : (lifted?.base ?? tone.base);
  if (layout && previous?.marks)
    return { colors: previous.paint.colors, layout, base, skin, edge: unwrap.size };
  const factors: Float32Array | null = ink
    ? null
    : (lifted?.factors ?? tone.factors);
  const colors: Float32Array = new Float32Array(3 * unwrap.sources.length);
  unwrap.sources.forEach((v: number, i: number): void => {
    for (let c: number = 0; c < 3; ++c)
      colors[3 * i + c] = (factors?.[3 * v + c] ?? 1) * (canal ? canal.colors[3 * v + c]! : 1);
  });
  const split: NonNullable<IHumanTexturePaint["layout"]> = layout ?? {
    ...unwrap,
    texel,
    normals: gatherHumanSkinRows(unwrap.sources, mesh.normals!, 3),
  };
  const white: readonly number[] | null = lifted?.wall ?? conjunctiva;
  // No chart spans the edge of the wall, so its vertices belong to it alone.
  if (white !== null) {
    const edge: Uint8Array = new Uint8Array(positions.length / 3);
    for (let i: number = 0; i < corners.length; ++i)
      if (
      wall[(i /
      3) |
      0] ===
      0
    )
      edge[corners[i]!] = 1;
    for (let i: number = 0; i < unwrap.indices.length; ++i)
      if (wall[(i / 3) | 0] === 1)
        for (let c: number = 0; c < 3; ++c)
          colors[3 * unwrap.indices[i]! +
            c] =
            (edge[corners[i]!] === 1 ? 1 : SHADED) * white[c]! / base[c]!;
    if (!layout) roundWall(prepared, positions, split, wall);
  }
  return {
    colors,
    layout: split,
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
  skin: Pick<IAutoMovieHumanPreparedSkin, "restBones">, placed: ArrayLike<number>,
  { indices, sources, normals }: NonNullable<IHumanTexturePaint["layout"]>, wall: Uint8Array,
): void {
  const turned: number[] | Float32Array = normals!;
  for (const { bone, worldPosition: { x, y, z } } of skin.restBones) {
    if (HUMAN_JOINT_TABLE.get(bone)?.part !== "Eye") continue;
    for (let i: number = 0; i < indices!.length; ++i) {
      const at: number = 3 * indices![i]!;
      const from: number = 3 * sources[indices![i]!]!;
      if (wall[(i / 3) | 0] === 0 || placed[from + 2]! * z <= 0) continue;
      const [dx, dy, dz]: [number, number, number] = [
        placed[from]! - x,
        placed[from + 1]! - y,
        placed[from + 2]! - z,
      ];
      const length: number = AutoMovieGeometryMath.hypot(dx, dy, dz);
      if (length === 0) continue;
      turned[at] = dx / length;
      turned[at + 1] = dy / length;
      turned[at + 2] = dz / length;
    }
  }
}

/**
 * One per triangle that lies wholly on the lining of the mouth, a nail, the inside of a nostril
 * or an ear, or the wall behind the lids.
 */
function closeTriangles(
  canals: Int32Array | undefined,
  regions: IHumanSkinRegions,
  wall: Uint8Array,
  corners: ArrayLike<number>,
  count: number,
): Uint8Array {
  const covered: Uint8Array = new Uint8Array(count);
  for (
    const vertices of
    [regions.lining, regions.nail.vertices, regions.edge.vertices]
  )
    for (let i: number = 0; i < vertices.length; ++i) covered[vertices[i]!] = 1;
  if (canals) for (let v: number = 0; v < count; ++v)
    if (canals[v]! >= 0) covered[v] = 1;
  return wall.map((walled: number, t: number): number => {
    const hits: number =
      covered[corners[3 * t]!]! +
      covered[corners[3 * t + 1]!]! +
      covered[corners[3 * t + 2]!]!;
    return walled === 1 || hits === 3 ? 1 : 0;
  });
}
