import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPicture,
  AutoMovieGeometryRandom,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieColor,
  IAutoMovieHumanPair,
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

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { HUMAN_LID_OWNERS } from "../eye-rig/HUMAN_LID_OWNERS";
import type { IHumanEyeGlobeSource } from "../head/eye-globe/IHumanEyeGlobeSource";
import { resolveHumanEyeGlobe } from "../head/eye-globe/resolveHumanEyeGlobe";
import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import { drawHumanSkinGrain } from "../skin-relief/drawHumanSkinGrain";
import { copyPreparedMesh } from "../skin-rig/archive/copyPreparedMesh";
import type { IHumanEyeGlobe } from "./IHumanEyeGlobe";
import type { IHumanPaintRevision } from "./IHumanPaintRevision";
import type { IHumanSkinPaint } from "./IHumanSkinPaint";
import type { IHumanTexturePaint } from "./IHumanTexturePaint";
import { bakeHumanIris } from "./bakeHumanIris";
import { deriveHumanSeed } from "./deriveHumanSeed";
import { prepareHumanSkinAppearance } from "./prepareHumanSkinAppearance";
import { resolveHumanEye } from "./resolveHumanEye";
import { settleHumanSkinFinish } from "./settleHumanSkinFinish";
import { unwrapHumanGlobe } from "./unwrapHumanGlobe";

const EYE_MATERIAL_ID: string = "human.eye";
const SKIN_MATERIAL_ID: string = "human.skin";
const CORNEA_IOR: number = 1.376;
const CORNEA_ROUGHNESS: number = 0.06;
const SCLERA_ROUGHNESS: number = 0.25;
const GLOBE_FRONT: number = 0.45;
const FILM_EDGE: number = 64;

/** Subsurface scattering diffusion profile for skin (d'Eon and Luebke 2007), metres. */
const SKIN_SUBSURFACE: NonNullable<IAutoMovieMaterial["subsurfaceRadius"]> =
  Object.freeze({ r: 0.001176, g: 0.000261, b: 0.000157 });

const EYE_SUBSURFACE: NonNullable<IAutoMovieMaterial["subsurfaceRadius"]> =
  Object.freeze({ r: 0.000261, g: 0.000261, b: 0.000261 });

interface ICachedFilm {
  readonly id: string;
  readonly png: string;
}

const FILM_CACHE: Map<string, ICachedFilm> = new Map();

/**
 * Paint a prepared person's skin and irises using a fast, real-time animator
 * texture pipeline with zero CPU triangle rasterization and zero vertex splitting.
 *
 * - **O(V) vertex pigmentation + regional tone**: melanin, eumelaninShare,
 *   haemoglobin, lips, nails, palms, flush, eyeShade, eyelid margins and
 *   authored `paint.base`/`undertone`/`patterns` write directly to vertex
 *   colours and PBR material parameters (`baseColor`, `roughness`,
 *   `specularIntensity`, `ior`, `subsurfaceRadius`).
 * - **Lightweight reusable tileable skin grain**: one cached 64x64 periodic
 *   micro-grain normal tile bound via `detailNormalTexture` over clean O(V)
 *   cylindrical UVs whenever `appearance.skin` is authored with relief.
 * - **Compact fast eye/iris texture**: deterministic 128x128 closed-form iris +
 *   sclera PNG and 64x64 cornea gloss film PNG with heterochromia support and
 *   O(V) globe UVs.
 *
 * @param prepared Immutable prepared skin.
 * @param author Authored pigmentation, skin finish and optional head eyeball measures.
 * @param size Optional requested texture edge hint, validated cleanly.
 * @param previous Optional prior revision layers for incremental compiler reuse.
 * @param readGrain Optional compiler-cached skin grain tile reader.
 */
export function paintHumanTexture(
  prepared: Pick<
    IAutoMovieHumanPreparedSkin,
    | "bodyMesh"
    | "coordinates"
    | "eyeMeshes"
    | "model"
    | "mouth"
    | "owners"
    | "restBones"
    | "revision"
    | "stationSpans"
  >,
  author: {
    appearance?: { skin?: IAutoMovieHumanSkinAppearance };
    pigmentation?: IAutoMovieHumanPigmentation;
    head?: IHumanEyeGlobeSource;
  },
  size?: number,
  previous?: IHumanPaintRevision,
  readGrain?: typeof drawHumanSkinGrain,
): IHumanTexturePaint {
  const settled = settleHumanSkinFinish(author.pigmentation, author.appearance?.skin);
  const { pigmentation } = settled;
  const patternSeed: number = settled.finish?.seed ?? deriveHumanSeed(prepared.revision);
  const finish: IAutoMovieHumanSkinAppearance | undefined =
    settled.finish && { ...settled.finish, seed: patternSeed };
  const findings: IHumanAppearanceFinding[] = [...settled.findings];

  if (size !== undefined && !(size > 0 && size < Infinity)) {
    findings.push({
      path: "size",
      reason: `${String(size)} is not a positive finite texture size, and the default size is used.`,
    });
  }

  const { bodyMesh, model } = prepared;
  const skinMat: IAutoMovieMaterial = findMaterial(model, SKIN_MATERIAL_ID);
  const skinBaseRgb: readonly [number, number, number] = [
    skinMat.baseColor.r,
    skinMat.baseColor.g,
    skinMat.baseColor.b,
  ];

  // Validate authored paint patterns deterministically even when tone is reused.
  const validPatterns: readonly NonNullable<NonNullable<IAutoMovieHumanSkinAppearance["paint"]>["patterns"]>[number][] =
    collectValidPatterns(finish, prepared.owners, findings);

  // 1. O(V) vertex pigmentation + regional tone (or reuse prior unchanged tone).
  let base: [number, number, number];
  let colors: Float32Array | number[] | undefined;
  let roughness: number = skinMat.roughness;
  let specularIntensity: number | undefined = skinMat.specularIntensity;
  let ior: number | undefined = skinMat.ior;
  let clipped: number = 0;

  const priorSkinMat: IAutoMovieMaterial | undefined = previous?.paint.materials.find(
    (entry: IAutoMovieMaterial): boolean => entry.id === SKIN_MATERIAL_ID,
  );
  if (previous?.tone && priorSkinMat !== undefined && previous.paint.colors !== undefined) {
    base = [priorSkinMat.baseColor.r, priorSkinMat.baseColor.g, priorSkinMat.baseColor.b];
    colors = previous.paint.colors;
    roughness = priorSkinMat.roughness;
    specularIntensity = priorSkinMat.specularIntensity;
    ior = priorSkinMat.ior;
    clipped = previous.paint.clipped;
  } else {
    const read = prepareHumanSkinAppearance({ ...prepared, eyeMeshes: [] });
    const paint: IHumanSkinPaint | undefined = read(pigmentation, finish);
    for (const name of paint?.missing ?? []) {
      findings.push({
        path: `skin.${name}`,
        reason: "This skin has no landmarks for it, and the rest is drawn.",
      });
    }
    if (paint?.roughness !== null && paint?.roughness !== undefined) roughness = paint.roughness;
    if (paint?.specularIntensity !== null && paint?.specularIntensity !== undefined)
      specularIntensity = paint.specularIntensity;
    if (paint?.ior !== null && paint?.ior !== undefined) ior = paint.ior;
    clipped = paint?.clipped ?? 0;

    const laid = layVertexColors(prepared, skinBaseRgb, paint, finish, validPatterns);
    base = laid.base;
    colors = laid.factors;
  }

  const images: IAutoMovieImage[] = [...(model.images ?? [])];
  const pushImage = (id: string, data: string): void => {
    if (images.every((entry: IAutoMovieImage): boolean => entry.id !== id)) {
      images.push({ id, mimeType: "image/png", data });
    }
  };

  // 2. Lightweight reusable tileable skin grain normal map + O(V) cylindrical UVs.
  let bodyUvs: Float32Array | number[] | undefined;
  let detailNormalTexture: IAutoMovieTextureReference | undefined;
  let detailNormalScale: number | undefined;

  if (finish !== undefined) {
    const pores: number = finish.pores ?? 0.5;
    const wrinkles: number = finish.wrinkles ?? 0;
    const reliefActive: boolean = pores > 0 || wrinkles > 0;
    if (reliefActive) {
      if (
        previous?.grain &&
        previous.paint.uvs !== undefined &&
        previous.paint.uvs !== null &&
        priorSkinMat?.detailNormalTexture !== undefined &&
        priorSkinMat.detailNormalTexture !== null &&
        typeof priorSkinMat.detailNormalTexture === "object"
      ) {
        bodyUvs = previous.paint.uvs;
        detailNormalTexture = priorSkinMat.detailNormalTexture;
        detailNormalScale = priorSkinMat.detailNormalScale;
        const priorGrainImg: IAutoMovieImage | undefined = previous.paint.images?.find(
          (entry: IAutoMovieImage): boolean => entry.id === detailNormalTexture!.asset,
        );
        if (priorGrainImg !== undefined) pushImage(priorGrainImg.id, priorGrainImg.data);
      } else {
        const grainStrength: number = pores > 0 ? pores : Math.min(0.35, 0.25 * wrinkles);
        const tile = (readGrain ?? drawHumanSkinGrain)(patternSeed, grainStrength);
        pushImage(tile.id, tile.png);
        const cyl = buildCylindricalUvs(bodyMesh.positions);
        bodyUvs = cyl.uvs;
        detailNormalTexture = {
          asset: tile.id,
          texCoord: 0,
          coordinateSource: "normalized",
          colorSpace: "linear",
          transform: {
            offset: { x: 0, y: 0 },
            scale: { x: cyl.repeatU, y: cyl.repeatV },
            rotationDeg: 0,
          },
          sampler: {
            wrapS: "repeat",
            wrapT: "repeat",
            minFilter: "linearMipmapLinear",
            magFilter: "linear",
          },
        };
        detailNormalScale = Math.min(1, 0.25 + 0.55 * pores + 0.2 * wrinkles);
      }
    }
  }

  // 3. Compact fast iris + sclera + cornea gloss textures (with heterochromia).
  let eyeParts: IAutoMovieModelPart[] = [];
  let eyeMaterials: IAutoMovieMaterial[] | undefined;

  if (pigmentation !== undefined && prepared.eyeMeshes.length > 0) {
    if (previous?.eyes && previous.paint.parts.length > 0) {
      eyeParts = [...previous.paint.parts];
      eyeMaterials = previous.paint.materials.filter((entry: IAutoMovieMaterial): boolean =>
        entry.id === EYE_MATERIAL_ID || entry.id === `${EYE_MATERIAL_ID}.left`,
      );
      for (const mat of eyeMaterials) {
        for (const binding of [mat.baseColorTexture, mat.metallicRoughnessTexture]) {
          if (binding !== null && binding !== undefined && typeof binding === "object") {
            const img: IAutoMovieImage | undefined = previous.paint.images?.find(
              (entry: IAutoMovieImage): boolean => entry.id === binding.asset,
            );
            if (img !== undefined) pushImage(img.id, img.data);
          }
        }
      }
    } else {
      const eyeBaseMat: IAutoMovieMaterial = findMaterial(model, EYE_MATERIAL_ID);
      const scleraRgb: readonly [number, number, number] = [
        eyeBaseMat.baseColor.r,
        eyeBaseMat.baseColor.g,
        eyeBaseMat.baseColor.b,
      ];
      const globes: IAutoMovieHumanPair<IHumanEyeGlobe.IDimensions> = {
        left: resolveHumanEyeGlobe(author.head?.face?.eyeGlobe?.left),
        right: resolveHumanEyeGlobe(author.head?.face?.eyeGlobe?.right),
      };
      const rightLook = resolveHumanEye(pigmentation, "right", patternSeed);
      const leftLook = resolveHumanEye(pigmentation, "left", patternSeed);
      const sameEyes: boolean =
        JSON.stringify([rightLook, globes.right]) === JSON.stringify([leftLook, globes.left]);
      const eyeSpecs: readonly {
        readonly id: string;
        readonly look: typeof rightLook;
        readonly globe: IHumanEyeGlobe.IDimensions;
      }[] = sameEyes
        ? [{ id: EYE_MATERIAL_ID, look: rightLook, globe: globes.right }]
        : [
            { id: EYE_MATERIAL_ID, look: rightLook, globe: globes.right },
            { id: `${EYE_MATERIAL_ID}.left`, look: leftLook, globe: globes.left },
          ];

      const irisEdge: number = size !== undefined && size >= 32 && size <= 128 ? size : 128;
      eyeMaterials = eyeSpecs.map((spec): IAutoMovieMaterial => {
        const baked = bakeHumanIris(spec.look, scleraRgb, spec.globe, irisEdge);
        const film = bakeCorneaFilm(spec.globe);
        pushImage(baked.id, baked.png);
        pushImage(film.id, film.png);
        return {
          ...eyeBaseMat,
          id: spec.id,
          name: spec.id,
          baseColor: { r: 1, g: 1, b: 1, a: eyeBaseMat.baseColor.a, hex: null },
          ior: CORNEA_IOR,
          specularIntensity: 1,
          roughness: SCLERA_ROUGHNESS,
          baseColorTexture: {
            asset: baked.id,
            texCoord: 0,
            colorSpace: "srgb",
            sampler: {
              wrapS: "clamp",
              wrapT: "clamp",
              minFilter: "linearMipmapLinear",
              magFilter: "linear",
            },
          },
          metallicRoughnessTexture: {
            asset: film.id,
            texCoord: 0,
            colorSpace: "linear",
            sampler: {
              wrapS: "clamp",
              wrapT: "clamp",
              minFilter: "linearMipmapLinear",
              magFilter: "linear",
            },
          },
          subsurfaceRadius: EYE_SUBSURFACE,
        };
      });

      const eyeByName: Map<string, IAutoMovieHumanPreparedSkinEye> = new Map(
        prepared.eyeMeshes.map((entry: IAutoMovieHumanPreparedSkinEye): [string, IAutoMovieHumanPreparedSkinEye] => [
          entry.name,
          entry,
        ]),
      );
      for (const part of model.parts) {
        const eye: IAutoMovieHumanPreparedSkinEye | undefined = eyeByName.get(part.id);
        if (eye === undefined) continue;
        const isLeft: boolean = HUMAN_JOINT_TABLE.get(eye.bone)?.side === "left";
        const turn: number = isLeft && eyeSpecs.length === 1 ? Math.PI / 2 : 0;
        const globeMesh: IAutoMovieMesh = copyPreparedMesh(eye.mesh);
        globeMesh.uvs = Array.from(unwrapHumanGlobe(eye.mesh.positions, turn));
        delete globeMesh.colors;
        eyeParts.push({
          ...part,
          material: isLeft ? eyeSpecs[eyeSpecs.length - 1]!.id : eyeSpecs[0]!.id,
          geometry: { type: "mesh", mesh: globeMesh },
        });
      }
    }
  }

  const materials: IAutoMovieMaterial[] = model.materials.flatMap(
    (entry: IAutoMovieMaterial): IAutoMovieMaterial | IAutoMovieMaterial[] => {
      if (entry.id === SKIN_MATERIAL_ID) {
        return {
          ...entry,
          baseColor: { r: base[0], g: base[1], b: base[2], a: entry.baseColor.a, hex: null },
          roughness,
          ...(specularIntensity !== undefined ? { specularIntensity } : {}),
          ...(ior !== undefined ? { ior } : {}),
          ...(finish !== undefined ? { subsurfaceRadius: SKIN_SUBSURFACE } : {}),
          ...(detailNormalTexture !== undefined ? { detailNormalTexture, detailNormalScale } : {}),
        };
      }
      if (entry.id === EYE_MATERIAL_ID && eyeMaterials !== undefined) {
        return eyeMaterials;
      }
      return entry;
    },
  );

  return {
    colors,
    ...(bodyUvs !== undefined ? { uvs: bodyUvs } : {}),
    images,
    parts: eyeParts,
    materials,
    clipped,
    findings,
  };
}

function findMaterial(model: IAutoMovieModel, id: string): IAutoMovieMaterial {
  const found: IAutoMovieMaterial | undefined = model.materials.find(
    (entry: IAutoMovieMaterial): boolean => entry.id === id,
  );
  if (found === undefined) throw new Error(`Missing the prepared material ${id}.`);
  return found;
}

function collectValidPatterns(
  finish: IAutoMovieHumanSkinAppearance | undefined,
  owners: readonly string[],
  findings: IHumanAppearanceFinding[],
): NonNullable<NonNullable<IAutoMovieHumanSkinAppearance["paint"]>["patterns"]>[number][] {
  const patterns = finish?.paint?.patterns;
  if (patterns === undefined || patterns.length === 0) return [];
  const ownerSet: ReadonlySet<string> = new Set(owners);
  const valid: NonNullable<NonNullable<IAutoMovieHumanSkinAppearance["paint"]>["patterns"]>[number][] = [];
  for (let i: number = 0; i < patterns.length; ++i) {
    const pattern = patterns[i]!;
    if (!ownerSet.has(pattern.at.owner)) {
      findings.push({
        path: `skin.paint.patterns[${i}].at.owner`,
        reason: `This skin has no part named ${pattern.at.owner}, and the pattern is left out.`,
      });
      continue;
    }
    valid.push(pattern);
  }
  return valid;
}

function layVertexColors(
  prepared: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "coordinates" | "owners">,
  skinBaseRgb: readonly [number, number, number],
  paint: IHumanSkinPaint | undefined,
  finish: IAutoMovieHumanSkinAppearance | undefined,
  patterns: readonly NonNullable<NonNullable<IAutoMovieHumanSkinAppearance["paint"]>["patterns"]>[number][],
): { readonly base: [number, number, number]; readonly factors: Float32Array } {
  const { bodyMesh, coordinates, owners } = prepared;
  const length: number = bodyMesh.positions.length;
  const own: ArrayLike<number> | undefined = bodyMesh.colors;
  const factors: Float32Array =
    own === undefined ? new Float32Array(length).fill(1) : Float32Array.from(own);

  if (paint !== undefined) {
    const verts: Uint32Array = paint.vertices;
    const pFactors: Float32Array = paint.factors;
    for (let row: number = 0; row < verts.length; ++row) {
      const dst: number = 3 * verts[row]!;
      const src: number = 3 * row;
      factors[dst] = pFactors[src]!;
      factors[dst + 1] = pFactors[src + 1]!;
      factors[dst + 2] = pFactors[src + 2]!;
    }
  }

  const base: [number, number, number] = [...(paint?.base ?? skinBaseRgb)];

  // Subtle eyelid margin harmonization in O(V).
  const isLid: Uint8Array = Uint8Array.from(owners, (name: string): number =>
    Number(HUMAN_LID_OWNERS.has(name)),
  );
  const vertexCount: number = length / 3;
  if (isLid.some((flag: number): boolean => flag === 1)) {
    for (let v: number = 0; v < vertexCount; ++v) {
      if (isLid[coordinates[3 * v]!] !== 1) continue;
      const turn: number = coordinates[3 * v + 2]! / (2 * Math.PI);
      if (turn > 0 && turn <= 0.5) {
        const dst: number = 3 * v;
        factors[dst] = factors[dst]! * 0.94;
        factors[dst + 1] = factors[dst + 1]! * 0.84;
        factors[dst + 2] = factors[dst + 2]! * 0.84;
      }
    }
  }

  // Apply authored paint.base / undertone / patterns directly to linear vertex RGB in O(V).
  const bodyPaint = finish?.paint;
  if (bodyPaint !== undefined) {
    const paintBase: IAutoMovieColor | undefined = bodyPaint.base;
    const paintBaseAlpha: number = paintBase?.a ?? 0;
    if (paintBase !== undefined && paintBaseAlpha > 0) {
      const a: number = Math.min(1, Math.max(0, paintBaseAlpha));
      const invA: number = 1 - a;
      const inv0: number = base[0] > 1e-6 ? 1 / base[0] : 1;
      const inv1: number = base[1] > 1e-6 ? 1 / base[1] : 1;
      const inv2: number = base[2] > 1e-6 ? 1 / base[2] : 1;
      const t0: number = paintBase.r * inv0;
      const t1: number = paintBase.g * inv1;
      const t2: number = paintBase.b * inv2;
      for (let i: number = 0; i < length; i += 3) {
        factors[i] = factors[i]! * invA + t0 * a;
        factors[i + 1] = factors[i + 1]! * invA + t1 * a;
        factors[i + 2] = factors[i + 2]! * invA + t2 * a;
      }
    }
    const undertone: IAutoMovieColor | undefined = bodyPaint.undertone;
    const undertoneAlpha: number = undertone?.a ?? 0;
    if (undertone !== undefined && undertoneAlpha > 0) {
      const a: number = Math.min(1, Math.max(0, undertoneAlpha)) * 0.35;
      const invA: number = 1 - a;
      for (let i: number = 0; i < length; i += 3) {
        factors[i] = factors[i]! * (invA + a * undertone.r);
        factors[i + 1] = factors[i + 1]! * (invA + a * undertone.g);
        factors[i + 2] = factors[i + 2]! * (invA + a * undertone.b);
      }
    }
    if (patterns.length > 0) {
      const ownerIndex: Map<string, number> = new Map(
        owners.map((name: string, idx: number): [string, number] => [name, idx]),
      );
      const inv0: number = base[0] > 1e-6 ? 1 / base[0] : 1;
      const inv1: number = base[1] > 1e-6 ? 1 / base[1] : 1;
      const inv2: number = base[2] > 1e-6 ? 1 / base[2] : 1;
      for (const pat of patterns) {
        const patAlpha: number = pat.color?.a ?? 0;
        if (pat.color === undefined || patAlpha <= 0) continue;
        const targetOwner: number | undefined = ownerIndex.get(pat.at.owner);
        if (targetOwner === undefined) continue;
        const alpha: number = Math.min(1, Math.max(0, patAlpha));
        const t0: number = pat.color.r * inv0;
        const t1: number = pat.color.g * inv1;
        const t2: number = pat.color.b * inv2;
        const halfS: number = Math.max(0.05, pat.heightMm / 250);
        const halfP: number = Math.max(0.12, pat.widthMm / 120);
        for (let v: number = 0; v < vertexCount; ++v) {
          if (coordinates[3 * v] !== targetOwner) continue;
          const ds: number = (coordinates[3 * v + 1]! - pat.at.station) / halfS;
          let dp: number = coordinates[3 * v + 2]! - pat.at.phase;
          while (dp > Math.PI) dp -= 2 * Math.PI;
          while (dp < -Math.PI) dp += 2 * Math.PI;
          const d2: number = ds * ds + (dp / halfP) * (dp / halfP);
          if (d2 >= 1) continue;
          const w: number = alpha * (1 - d2);
          const dst: number = 3 * v;
          factors[dst] = factors[dst]! + w * (t0 - factors[dst]!);
          factors[dst + 1] = factors[dst + 1]! + w * (t1 - factors[dst + 1]!);
          factors[dst + 2] = factors[dst + 2]! + w * (t2 - factors[dst + 2]!);
        }
      }
    }
  }

  // Normalize so every vertex factor stays strictly within [0, 1].
  for (let c: number = 0; c < 3; ++c) {
    let peak: number = 1;
    for (let i: number = c; i < length; i += 3) {
      const value: number = factors[i]!;
      if (value < 0) factors[i] = 0;
      else if (value > peak) peak = value;
    }
    if (peak > 1) {
      const nextBase: number = Math.min(1, base[c]! * peak);
      const scale: number = nextBase > 1e-9 ? base[c]! / nextBase : 0;
      base[c] = nextBase;
      for (let i: number = c; i < length; i += 3) {
        const scaled: number = factors[i]! * scale;
        factors[i] = scaled > 1 ? 1 : scaled < 0 ? 0 : scaled;
      }
    }
  }

  return { base, factors };
}

/**
 * Compute O(V) normalized cylindrical UVs in `[0, 1]` centered on the body
 * axis (`+X` forward, `+Y` up) with repeat counts proportional to body size
 * so the 64x64 tileable micro-grain normal tile renders at consistent physical
 * pore scale across any figure height.
 */
function buildCylindricalUvs(
  positions: number[] | Float32Array,
): { readonly uvs: Float32Array; readonly repeatU: number; readonly repeatV: number } {
  const count: number = positions.length / 3;
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (let i: number = 0; i < positions.length; i += 3) {
    const x: number = positions[i]!;
    const y: number = positions[i + 1]!;
    const z: number = positions[i + 2]!;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const cx: number = 0.5 * (minX + maxX);
  const cz: number = 0.5 * (minZ + maxZ);
  const spanY: number = maxY - minY;
  const invSpanY: number = spanY > 1e-6 ? 1 / spanY : 0;
  const invTwoPi: number = 1 / (2 * Math.PI);
  const uvs: Float32Array = new Float32Array(2 * count);
  for (let v: number = 0; v < count; ++v) {
    const dx: number = positions[3 * v]! - cx;
    const y: number = positions[3 * v + 1]!;
    const dz: number = positions[3 * v + 2]! - cz;
    const u: number = 0.5 + AutoMovieGeometryMath.atan2(dz, dx) * invTwoPi;
    const vv: number = invSpanY === 0 ? 0.5 : (y - minY) * invSpanY;
    uvs[2 * v] = u < 0 ? 0 : u > 1 ? 1 : u;
    uvs[2 * v + 1] = vv < 0 ? 0 : vv > 1 ? 1 : vv;
  }
  // Target ~2.5 cm physical tile period for micro-grain skin pores.
  const tileM: number = 0.025;
  const approxCircumference: number = Math.PI * Math.max(0.05, 0.5 * (maxX - minX + maxZ - minZ));
  const repeatU: number = Math.max(2, Math.round(approxCircumference / tileM));
  const repeatV: number = Math.max(2, Math.round(Math.max(0.05, spanY) / tileM));
  return { uvs, repeatU, repeatV };
}

function bakeCorneaFilm(
  globe: Pick<IHumanEyeGlobe.IDimensions, "limbusRadius" | "radial">,
): ICachedFilm {
  const ratio: number = globe.radial / globe.limbusRadius;
  const key: string = `${FILM_EDGE}:${ratio.toFixed(6)}`;
  const cached: ICachedFilm | undefined = FILM_CACHE.get(key);
  if (cached !== undefined) return cached;

  const scale: number = ratio / (GLOBE_FRONT * FILM_EDGE);
  const filmRatio: number = CORNEA_ROUGHNESS / SCLERA_ROUGHNESS;
  const half: number = FILM_EDGE / 2;
  const stride: number = 3 * FILM_EDGE;
  const pixels: Uint8Array = new Uint8Array(3 * FILM_EDGE * FILM_EDGE).fill(255);
  for (let y: number = 0; y < half; ++y) {
    const row: number = y * stride;
    const up: number = y + 0.5 - half;
    for (let x: number = 0; x < half; ++x) {
      const aside: number = x + 0.5 - half;
      const r: number = scale * Math.sqrt(aside * aside + up * up);
      const green: number = Math.round(
        255 * (filmRatio + (1 - filmRatio) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(1, 1.12, r)),
      );
      pixels[row + 3 * x + 1] = green;
      pixels[row + 3 * (FILM_EDGE - 1 - x) + 1] = green;
    }
    pixels.copyWithin((FILM_EDGE - 1 - y) * stride, row, row + stride);
  }
  const png: string = AutoMovieGeometryPicture.encodeAutoMoviePng({
    width: FILM_EDGE,
    height: FILM_EDGE,
    channels: 3,
    pixels,
  });
  const id: string = `human.film.${AutoMovieGeometryRandom.deriveSeed("film", key)}`;
  const entry: ICachedFilm = { id, png };
  FILM_CACHE.set(key, entry);
  return entry;
}
