import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieColor,
  IAutoMovieHumanPair,
  IAutoMovieHumanPigmentation,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinAppearance,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { HUMAN_EAR_OWNERS } from "../hair-surface/HUMAN_EAR_OWNERS";
import { resolveHumanEyeGlobe } from "../head/eye-globe/resolveHumanEyeGlobe";
import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import { HUMAN_MOUTH_LINING_OWNERS } from "../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import { HUMAN_NAIL_OWNERS } from "../skin-rig/HUMAN_NAIL_OWNERS";
import type { IHumanEyeGlobe } from "./IHumanEyeGlobe";
import type { IHumanIrisPaint } from "./IHumanIrisPaint";
import type { IHumanSkinPaint } from "./IHumanSkinPaint";
import { deriveHumanSeed } from "./deriveHumanSeed";
import { fitHumanLipGroups } from "./fitHumanLipGroups";
import { humanSkinReflectance } from "./humanSkinReflectance";
import { resolveHumanEye } from "./resolveHumanEye";

type ISkin = Pick<
  IAutoMovieHumanPreparedSkin,
  | "bodyMesh"
  | "coordinates"
  | "eyeMeshes"
  | "model"
  | "mouth"
  | "owners"
  | "restBones"
  | "revision"
>;

interface IReflectance {
  readonly rgb: readonly [number, number, number];
  readonly clipped: number;
}

interface ISkinTone {
  readonly skin: IReflectance;
  readonly regions: Readonly<Record<string, IReflectance>>;
}

const EMPTY_VERTICES: Uint32Array = new Uint32Array(0);
const EMPTY_FACTORS: Float32Array = new Float32Array(0);
const USUAL_SHARE: number = 0.5;
const SKIN_IOR: number = 1.4;
const DEFAULT_MUCOSA: readonly [number, number, number] = [0.385, 0.138, 0.116];
const SHADE_SCALE: readonly [number, number, number] = [0.84, 0.81, 0.85];
const MAX_HAEMOGLOBIN: number = 0.32;
const MAX_MELANIN: number = 0.5;
const LIP_GROUPS = [...fitHumanLipGroups()].sort(
  (a, b): number => a.skin.melanin - b.skin.melanin,
);

interface IRegionMasks {
  readonly vertices: Uint32Array;
  readonly prepared: Float32Array;
  readonly lining: Uint8Array;
  readonly lip: Float32Array;
  readonly palm: Float32Array;
  readonly nail: Float32Array;
  readonly edge: Float32Array;
  readonly flush: Float32Array;
  readonly shade: Float32Array;
  readonly mucosa: readonly [number, number, number];
}

/**
 * Resolve O(V) vertex pigmentation, regional tone and PBR surface parameters
 * for one immutable prepared skin generation.
 *
 * Maps `melanin`, `eumelaninShare`, `haemoglobin`, `epidermisMm`, `oxygenation`,
 * `flush`, `eyeShade`, lips, nails, palms, oral mucosa and skin `oiliness`
 * directly into per-vertex linear RGB factors and material response without
 * mesh raycasting or atlas rasterization.
 */
export function prepareHumanSkinAppearance(
  skin: ISkin,
  globe?: IAutoMovieHumanPair<IHumanEyeGlobe.IDimensions>,
): (
  pigmentation?: IAutoMovieHumanPigmentation,
  appearance?: Pick<
    IAutoMovieHumanSkinAppearance,
    "oiliness" | "seed" | "flush" | "eyeShade"
  >,
) => IHumanSkinPaint | undefined {
  const revision: string = skin.revision;
  const bodyMesh: IAutoMovieMesh = skin.bodyMesh;
  let masks: IRegionMasks | undefined;
  let lastPigmentKey: string = "";
  let lastTone: ISkinTone | undefined;
  let lastFlush: number = -1;
  let lastShade: number = -1;
  let lastFactors: Float32Array = EMPTY_FACTORS;
  let lastEyeKeys: string[] = [];
  let lastEyes: readonly IHumanIrisPaint[] = [];
  let lastPaint: IHumanSkinPaint | undefined;

  return (
    pigmentation?: IAutoMovieHumanPigmentation,
    appearance?: Pick<
      IAutoMovieHumanSkinAppearance,
      "oiliness" | "seed" | "flush" | "eyeShade"
    >,
  ): IHumanSkinPaint | undefined => {
    if (skin.revision !== revision || skin.bodyMesh !== bodyMesh)
      throw new Error("Stale skin appearance generation");
    if (pigmentation === undefined && appearance === undefined)
      return undefined;

    const oil: number | null = appearance === undefined ? null : appearance.oiliness;
    const finishProps: Pick<IHumanSkinPaint, "roughness" | "specularIntensity" | "ior"> =
      oil === null
        ? { roughness: null, specularIntensity: null, ior: null }
        : {
            roughness: Math.max(0.28, Math.min(0.85, 0.62 - 0.24 * oil)),
            specularIntensity: oil,
            ior: SKIN_IOR,
          };

    if (pigmentation === undefined) {
      if (lastPaint?.base === null && lastPaint.specularIntensity === oil)
        return lastPaint;
      lastPaint = {
        bodyMesh,
        base: null,
        ...finishProps,
        vertices: EMPTY_VERTICES,
        factors: EMPTY_FACTORS,
        eyes: [],
        clipped: 0,
        missing: [],
      };
      return lastPaint;
    }

    const { melanin, eumelaninShare, haemoglobin, epidermisMm, oxygenation } = pigmentation;
    const effectiveEu: number = melanin === 0 ? 0 : eumelaninShare;
    const pigmentKey: string =
      `${melanin}|${effectiveEu}|${haemoglobin}|${epidermisMm ?? ""}|${oxygenation ?? ""}`;
    if (lastTone === undefined || pigmentKey !== lastPigmentKey) {
      lastTone = evaluateTone(melanin, eumelaninShare, haemoglobin, epidermisMm, oxygenation);
      lastPigmentKey = pigmentKey;
      lastFactors = EMPTY_FACTORS;
    }

    const flushShare: number = appearance?.flush ?? USUAL_SHARE;
    const shadeShare: number = appearance?.eyeShade ?? USUAL_SHARE;
    if (lastFactors === EMPTY_FACTORS || lastFlush !== flushShare || lastShade !== shadeShare) {
      masks ??= buildRegionMasks(skin);
      lastFactors = evaluateFactors(masks, lastTone, flushShare / USUAL_SHARE, shadeShare / USUAL_SHARE);
      lastFlush = flushShare;
      lastShade = shadeShare;
    }

    const seed: number = appearance?.seed ?? deriveHumanSeed(revision);
    if (skin.eyeMeshes.length > 0) {
      const eyeInput: Pick<IAutoMovieHumanPigmentation, "iris" | "eyes"> = {
        iris: pigmentation.iris,
        ...(pigmentation.eyes && { eyes: pigmentation.eyes }),
      };
      let changed: IHumanIrisPaint[] | undefined;
      let keys: string[] | undefined;
      for (let i: number = 0; i < skin.eyeMeshes.length; ++i) {
        const eye = skin.eyeMeshes[i]!;
        const side: "left" | "right" = HUMAN_JOINT_TABLE.get(eye.bone)?.side ?? "right";
        const look = resolveHumanEye(eyeInput, side, seed);
        const key: string = JSON.stringify(look);
        if (lastEyeKeys[i] === key) continue;
        changed ??= lastEyes.slice();
        changed[i] = {
          name: eye.name,
          factors: paintIrisVertices(eye.mesh.positions, look, globe?.[side]),
        };
        keys ??= lastEyeKeys.slice();
        keys[i] = key;
      }
      if (changed !== undefined && keys !== undefined) {
        lastEyes = changed;
        lastEyeKeys = keys;
      }
    }

    if (
      lastPaint?.base === lastTone.skin.rgb &&
      lastPaint.factors === lastFactors &&
      lastPaint.eyes === lastEyes &&
      lastPaint.specularIntensity === oil
    )
      return lastPaint;

    let clipped: number = lastTone.skin.clipped;
    for (const region of Object.values(lastTone.regions))
      if (region.clipped > clipped) clipped = region.clipped;

    lastPaint = {
      bodyMesh,
      tone: lastTone,
      base: lastTone.skin.rgb,
      ...finishProps,
      vertices: masks!.vertices,
      factors: lastFactors,
      eyes: lastEyes,
      clipped,
      missing: [],
    };
    return lastPaint;
  };
}

function evaluateTone(
  melanin: number,
  eumelaninShare: number,
  haemoglobin: number,
  epidermisMm?: number,
  oxygenation?: number,
): ISkinTone {
  const epi: number = epidermisMm ?? 0.1;
  const oxy: number = oxygenation ?? 0.75;
  const skin: IReflectance = humanSkinReflectance(melanin, eumelaninShare, haemoglobin, {
    epidermisMm: epi,
    oxygenation: oxy,
  });

  // Interpolate lip melanin/haemoglobin from the four measured skin/lip groups.
  let next: number = 0;
  while (next < LIP_GROUPS.length && LIP_GROUPS[next]!.skin.melanin < melanin) ++next;
  const above = LIP_GROUPS[Math.min(next, LIP_GROUPS.length - 1)]!;
  const below = LIP_GROUPS[Math.max(0, next - 1)]!;
  const span: number = above.skin.melanin - below.skin.melanin;
  const t: number = span === 0 ? 0 : (melanin - below.skin.melanin) / span;
  const skinM: number = below.skin.melanin + t * (above.skin.melanin - below.skin.melanin);
  const lipM: number = below.lip.melanin + t * (above.lip.melanin - below.lip.melanin);
  const skinHb: number = below.skin.haemoglobin + t * (above.skin.haemoglobin - below.skin.haemoglobin);
  const lipHb: number = below.lip.haemoglobin + t * (above.lip.haemoglobin - below.lip.haemoglobin);
  const lipMelanin: number = Math.min(MAX_MELANIN, (melanin * lipM) / Math.max(1e-9, skinM));
  const lipBlood: number = Math.min(
    MAX_HAEMOGLOBIN,
    lipHb * AutoMovieGeometryMath.pow(Math.max(1e-9, haemoglobin) / skinHb, 0.65),
  );

  const lip: IReflectance = humanSkinReflectance(lipMelanin, eumelaninShare, lipBlood, {
    epidermisMm: epi * 0.75,
    oxygenation: oxy,
  });
  const palm: IReflectance = humanSkinReflectance(melanin * 0.2, eumelaninShare, haemoglobin, {
    epidermisMm: epi,
    oxygenation: oxy,
  });
  const nail: IReflectance = humanSkinReflectance(
    melanin * 0.15,
    eumelaninShare,
    Math.min(MAX_HAEMOGLOBIN, haemoglobin * 1.5),
    { epidermisMm: epi, oxygenation: oxy },
  );
  const edge: IReflectance = humanSkinReflectance(
    melanin * 0.1,
    eumelaninShare,
    Math.min(MAX_HAEMOGLOBIN, haemoglobin * 0.3),
    { epidermisMm: epi, oxygenation: oxy },
  );
  const flush: IReflectance = humanSkinReflectance(
    melanin,
    eumelaninShare,
    Math.min(MAX_HAEMOGLOBIN, haemoglobin * 1.8),
    { epidermisMm: epi, oxygenation: oxy },
  );
  const shade: IReflectance = {
    rgb: [
      skin.rgb[0] * SHADE_SCALE[0],
      skin.rgb[1] * SHADE_SCALE[1],
      skin.rgb[2] * SHADE_SCALE[2],
    ],
    clipped: skin.clipped,
  };

  return {
    skin,
    regions: { lip, palm, nail, edge, flush, shade },
  };
}

function buildRegionMasks(skin: ISkin): IRegionMasks {
  const positions: ArrayLike<number> = skin.bodyMesh.positions;
  const normals: ArrayLike<number> | null = skin.bodyMesh.normals;
  const count: number = positions.length / 3;
  const coords: ArrayLike<number> = skin.coordinates;
  const owners: readonly string[] = skin.owners;

  const isLiningOwner: Uint8Array = new Uint8Array(owners.length);
  const isLipOwner: Uint8Array = new Uint8Array(owners.length);
  const isNailOwner: Uint8Array = new Uint8Array(owners.length);
  const isEarOwner: Uint8Array = new Uint8Array(owners.length);
  const isPalmOwner: Uint8Array = new Uint8Array(owners.length);
  const isHeadOwner: Uint8Array = new Uint8Array(owners.length);
  for (let i: number = 0; i < owners.length; ++i) {
    const name: string = owners[i]!;
    if (HUMAN_MOUTH_LINING_OWNERS.has(name)) isLiningOwner[i] = 1;
    if (name === "lips") isLipOwner[i] = 1;
    if (HUMAN_NAIL_OWNERS.has(name)) isNailOwner[i] = 1;
    if (HUMAN_EAR_OWNERS.has(name)) isEarOwner[i] = 1;
    if (
      name.includes("palm") ||
      name.includes("sole") ||
      name.includes("hand") ||
      name.includes("foot")
    )
      isPalmOwner[i] = 1;
    if (name === "head" || name === "head.mass" || name === "nose" || name === "lips")
      isHeadOwner[i] = 1;
  }

  // Locate eye bones for closed-form cheek flush and under-eye shade weights.
  const eyeBones: IAutoMovieResolvedBone[] = skin.restBones.filter(
    (bone: IAutoMovieResolvedBone): boolean => HUMAN_JOINT_TABLE.get(bone.bone)?.part === "Eye",
  );
  const hasFace: boolean = eyeBones.length === 2;
  const eyeX: number = hasFace
    ? 0.5 * (eyeBones[0]!.worldPosition.x + eyeBones[1]!.worldPosition.x)
    : 0;
  const eyeY: number = hasFace
    ? 0.5 * (eyeBones[0]!.worldPosition.y + eyeBones[1]!.worldPosition.y)
    : 0;
  const eyeHalfZ: number = hasFace
    ? 0.5 * (Math.abs(eyeBones[0]!.worldPosition.z) + Math.abs(eyeBones[1]!.worldPosition.z))
    : 0.031;

  // Mouth vermilion ellipse in metres (from prepared oral landmarks).
  const stomionM: number = (skin.mouth?.stomion ?? 0) / 1000;
  const mouthWidthM: number = Math.max(0.008, (skin.mouth?.width ?? 0) / 1000);
  const mouthUpperM: number = Math.max(0.004, (skin.mouth?.upper ?? 8) / 1000);
  const mouthLowerM: number = Math.max(0.004, (skin.mouth?.lower ?? 9) / 1000);
  const hasMouth: boolean = skin.mouth?.stomion !== undefined && skin.mouth?.width !== undefined;

  const mucosaMat = skin.model.materials.find((m): boolean => m.id === "human.mucosa");
  const mucosaColor: IAutoMovieColor | undefined = mucosaMat?.baseColor;
  const mucosa: readonly [number, number, number] =
    mucosaColor !== undefined
      ? [mucosaColor.r, mucosaColor.g, mucosaColor.b]
      : DEFAULT_MUCOSA;

  const rawColors: ArrayLike<number> | undefined = skin.bodyMesh.colors;
  const vertices: number[] = [];
  const liningArr: number[] = [];
  const lipArr: number[] = [];
  const palmArr: number[] = [];
  const nailArr: number[] = [];
  const edgeArr: number[] = [];
  const flushArr: number[] = [];
  const shadeArr: number[] = [];

  for (let v: number = 0; v < count; ++v) {
    const o3: number = 3 * v;
    const ownerIdx: number = coords[o3]! | 0;
    const station: number = coords[o3 + 1]!;
    const x: number = positions[o3]!;
    const y: number = positions[o3 + 1]!;
    const z: number = positions[o3 + 2]!;
    const nx: number = normals !== null ? normals[o3]! : 1;
    const ny: number = normals !== null ? normals[o3 + 1]! : 0;

    let liningW: number = 0;
    let lipW: number = 0;
    let palmW: number = 0;
    let nailW: number = 0;
    let edgeW: number = 0;
    let flushW: number = 0;
    let shadeW: number = 0;

    if (isLiningOwner[ownerIdx] === 1) {
      liningW = 1;
    } else if (isNailOwner[ownerIdx] === 1) {
      const clampedStation: number = station < 0 ? 0 : station > 1 ? 1 : station;
      const tip: number = smoothstep(0.68, 0.9, clampedStation);
      nailW = 1 - tip;
      edgeW = tip;
    } else {
      if (isLipOwner[ownerIdx] === 1) {
        lipW = 1;
      } else if (hasMouth && isHeadOwner[ownerIdx] === 1 && nx > 0.25 && x > eyeX - 0.03) {
        const dy: number = y - stomionM;
        const ry: number = dy >= 0 ? mouthUpperM : mouthLowerM;
        const u: number = z / mouthWidthM;
        const w: number = dy / ry;
        const dist2: number = u * u + w * w;
        if (dist2 < 1.25) lipW = 1 - smoothstep(0.75, 1.25, dist2);
      }

      if (isPalmOwner[ownerIdx] === 1 && ny < -0.15) {
        palmW = smoothstep(-0.15, -0.55, ny);
      }

      if (isEarOwner[ownerIdx] === 1) {
        flushW = 0.65;
      } else if (hasFace && isHeadOwner[ownerIdx] === 1 && nx > 0.15) {
        const absZ: number = Math.abs(z);
        // Cheekbone blush centered below and lateral to the eyes.
        const cheekDz: number = (absZ - eyeHalfZ * 1.15) / (eyeHalfZ * 0.95);
        const cheekDy: number = (y - (eyeY - 0.026)) / 0.024;
        const cheek: number = 0.55 * AutoMovieGeometryMath.exp(-0.5 * (cheekDz * cheekDz + cheekDy * cheekDy));
        // Subtle nose tip/bridge warmth.
        const noseDz: number = absZ / 0.016;
        const noseDy: number = (y - (eyeY - 0.028)) / 0.022;
        const nose: number = 0.45 * AutoMovieGeometryMath.exp(-0.5 * (noseDz * noseDz + noseDy * noseDy));
        flushW = Math.min(1, Math.max(cheek, nose));

        // Subtle under-eye shade just below the lower lid.
        const underDz: number = (absZ - eyeHalfZ) / (eyeHalfZ * 0.55);
        const underDy: number = (y - (eyeY - 0.012)) / 0.009;
        shadeW = AutoMovieGeometryMath.exp(-0.5 * (underDz * underDz + underDy * underDy));
      }
    }

    if (
      liningW === 0 &&
      lipW < 1e-4 &&
      palmW < 1e-4 &&
      nailW < 1e-4 &&
      edgeW < 1e-4 &&
      flushW < 1e-4 &&
      shadeW < 1e-4
    )
      continue;

    vertices.push(v);
    liningArr.push(liningW);
    lipArr.push(lipW);
    palmArr.push(palmW);
    nailArr.push(nailW);
    edgeArr.push(edgeW);
    flushArr.push(flushW);
    shadeArr.push(shadeW);
  }

  const rowCount: number = vertices.length;
  const prepared: Float32Array = new Float32Array(3 * rowCount);
  for (let row: number = 0; row < rowCount; ++row) {
    const v: number = vertices[row]!;
    if (rawColors === undefined) {
      prepared[3 * row] = 1;
      prepared[3 * row + 1] = 1;
      prepared[3 * row + 2] = 1;
    } else {
      prepared[3 * row] = rawColors[3 * v]!;
      prepared[3 * row + 1] = rawColors[3 * v + 1]!;
      prepared[3 * row + 2] = rawColors[3 * v + 2]!;
    }
  }

  return {
    vertices: Uint32Array.from(vertices),
    prepared,
    lining: Uint8Array.from(liningArr),
    lip: Float32Array.from(lipArr),
    palm: Float32Array.from(palmArr),
    nail: Float32Array.from(nailArr),
    edge: Float32Array.from(edgeArr),
    flush: Float32Array.from(flushArr),
    shade: Float32Array.from(shadeArr),
    mucosa,
  };
}

function evaluateFactors(
  masks: IRegionMasks,
  tone: ISkinTone,
  flushScale: number,
  shadeScale: number,
): Float32Array {
  const skin: readonly [number, number, number] = tone.skin.rgb;
  if (skin[0] <= 0 || skin[1] <= 0 || skin[2] <= 0)
    throw new RangeError("Skin albedo must be positive to carry regional factors");

  const inv0: number = 1 / skin[0];
  const inv1: number = 1 / skin[1];
  const inv2: number = 1 / skin[2];
  const lip: readonly [number, number, number] = tone.regions.lip!.rgb;
  const palm: readonly [number, number, number] = tone.regions.palm!.rgb;
  const nail: readonly [number, number, number] = tone.regions.nail!.rgb;
  const edge: readonly [number, number, number] = tone.regions.edge!.rgb;
  const flush: readonly [number, number, number] = tone.regions.flush!.rgb;
  const shade: readonly [number, number, number] = tone.regions.shade!.rgb;

  const dLip0: number = lip[0] * inv0 - 1;
  const dLip1: number = lip[1] * inv1 - 1;
  const dLip2: number = lip[2] * inv2 - 1;
  const dPalm0: number = palm[0] * inv0 - 1;
  const dPalm1: number = palm[1] * inv1 - 1;
  const dPalm2: number = palm[2] * inv2 - 1;
  const dNail0: number = nail[0] * inv0 - 1;
  const dNail1: number = nail[1] * inv1 - 1;
  const dNail2: number = nail[2] * inv2 - 1;
  const dEdge0: number = edge[0] * inv0 - 1;
  const dEdge1: number = edge[1] * inv1 - 1;
  const dEdge2: number = edge[2] * inv2 - 1;
  const dFlush0: number = flushScale * (flush[0] * inv0 - 1);
  const dFlush1: number = flushScale * (flush[1] * inv1 - 1);
  const dFlush2: number = flushScale * (flush[2] * inv2 - 1);
  const dShade0: number = shadeScale * (shade[0] * inv0 - 1);
  const dShade1: number = shadeScale * (shade[1] * inv1 - 1);
  const dShade2: number = shadeScale * (shade[2] * inv2 - 1);

  const rowCount: number = masks.vertices.length;
  const out: Float32Array = new Float32Array(3 * rowCount);
  const { prepared, lining, mucosa } = masks;

  for (let row: number = 0, dst: number = 0; row < rowCount; ++row, dst += 3) {
    if (lining[row] === 1) {
      out[dst] = mucosa[0] * inv0;
      out[dst + 1] = mucosa[1] * inv1;
      out[dst + 2] = mucosa[2] * inv2;
      continue;
    }
    const wNail: number = masks.nail[row]!;
    const wEdge: number = masks.edge[row]!;
    const bareAfterNail: number = 1 - Math.min(1, wNail + wEdge);
    const wLip: number = masks.lip[row]! * bareAfterNail;
    const bareAfterLip: number = bareAfterNail * (1 - masks.lip[row]!);
    const wPalm: number = masks.palm[row]! * bareAfterLip;
    const bareAfterPalm: number = bareAfterLip * (1 - masks.palm[row]!);
    const wFlush: number = masks.flush[row]! * bareAfterPalm;
    const wShade: number = masks.shade[row]! * bareAfterPalm;

    const f0: number =
      1 + wNail * dNail0 + wEdge * dEdge0 + wLip * dLip0 + wPalm * dPalm0 + wFlush * dFlush0 + wShade * dShade0;
    const f1: number =
      1 + wNail * dNail1 + wEdge * dEdge1 + wLip * dLip1 + wPalm * dPalm1 + wFlush * dFlush1 + wShade * dShade1;
    const f2: number =
      1 + wNail * dNail2 + wEdge * dEdge2 + wLip * dLip2 + wPalm * dPalm2 + wFlush * dFlush2 + wShade * dShade2;

    out[dst] = Math.max(0, prepared[dst]! * f0);
    out[dst + 1] = Math.max(0, prepared[dst + 1]! * f1);
    out[dst + 2] = Math.max(0, prepared[dst + 2]! * f2);
  }
  return out;
}

function paintIrisVertices(
  positions: ArrayLike<number>,
  look: ReturnType<typeof resolveHumanEye>,
  globe: IHumanEyeGlobe.IDimensions = resolveHumanEyeGlobe(),
): Float32Array {
  const { hypot }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
  let equator: number = 0;
  for (let v: number = 0; v < positions.length; v += 3)
    equator = Math.max(equator, hypot(positions[v + 1]!, positions[v + 2]!));
  if (equator <= 0)
    throw new RangeError("An iris needs a globe with a positive radius.");
  const limbus: number = (globe.limbusRadius * equator) / globe.radial;
  const pupil: number = globe.pupilRadius / globe.limbusRadius;
  const factors: Float32Array = new Float32Array(positions.length).fill(1);
  const { stroma, collarette } = look.palette;
  const { ring, limbalWidth, limbalDarkness } = look.pattern;
  for (let v: number = 0; v < positions.length; v += 3) {
    if (positions[v]! <= 0) continue;
    const r: number = hypot(positions[v + 1]!, positions[v + 2]!) / limbus;
    if (r >= 1.05) continue;
    const cover: number = 1 - smoothstep(0.95, 1.05, r);
    const black: number = 1 - smoothstep(pupil - 0.05, pupil + 0.05, r);
    const inner: number = ring * (1 - smoothstep(pupil + 0.08, pupil + 0.42, r));
    const outer: number = smoothstep(1 - limbalWidth, 1, r) * limbalDarkness;
    const gain: number = 1 - outer;
    for (let c: number = 0; c < 3; ++c) {
      const irisColor: number = Math.min(1, (stroma[c]! + (collarette[c]! - stroma[c]!) * inner) * gain);
      const rgb: number = irisColor + (0.001 - irisColor) * black;
      factors[v + c] = 1 + (rgb - 1) * cover;
    }
  }
  return factors;
}

function smoothstep(a: number, b: number, x: number): number {
  const t: number = (x - a) / (b - a);
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t);
}
