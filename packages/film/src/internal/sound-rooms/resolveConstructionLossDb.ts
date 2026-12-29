import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieModelMaterial,
  IAutoMovieEnvironmentRoomFace,
} from "@automovie/interface";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/** Standard octave-band center frequencies (Hz) for partition transmission loss (#8846 / #9007). */
const LOSS_BANDS_HZ: readonly [number, number, number] = [250, 1000, 4000];

/**
 * Nominal single-leaf panel thicknesses in metres used with Field-Incidence Mass Law
 * `TL(f) = 20 log10(m * f) - 47` when a custom `IAutoMovieModelSubstance` supplies
 * measured density (`kg/m^3`) without a built-in material entry.
 */
const OPENING_LEAF_THICKNESS_M: number = 0.04;
const SOLID_WALL_THICKNESS_M: number = 0.15;

/**
 * Published single-partition sound transmission loss (dB) at `[250, 1000, 4000]` Hz
 * for AutoMovie's standard physical materials (ISO 717-1 / Kuttruff / Harris).
 */
const STANDARD_MATERIAL_LOSS_DB: Readonly<
  Record<string, readonly [number, number, number]>
> = Object.freeze({
  stone: [44, 54, 64],
  concrete: [42, 52, 62],
  asphalt: [40, 50, 60],
  brick: [38, 48, 58],
  lead: [36, 46, 56],
  ceramic: [32, 42, 52],
  steel: [28, 38, 48],
  iron: [28, 38, 48],
  ice: [26, 36, 46],
  composite: [24, 34, 42],
  aluminium: [22, 32, 42],
  glass: [20, 30, 34],
  wood: [20, 30, 34],
  plastic: [16, 26, 36],
  teflon: [16, 26, 36],
  rubber: [14, 24, 34],
  leather: [14, 24, 34],
  sole: [14, 24, 34],
  hoof: [14, 24, 34],
  wax: [14, 24, 34],
  fabric: [4, 10, 18],
  felt: [4, 10, 18],
  foam: [3, 8, 15],
  paper: [3, 8, 15],
  skin: [3, 8, 15],
  food: [3, 8, 15],
});

/** Fallback acoustic class mapping when a custom substance declares no density. */
const ACOUSTIC_CLASS_LOSS_DB: Readonly<
  Record<string, readonly [number, number, number]>
> = Object.freeze({
  stone: [42, 52, 62],
  metal: [28, 38, 48],
  glass: [20, 30, 34],
  wood: [20, 30, 34],
  plastic: [16, 26, 36],
  soft: [4, 10, 18],
});

function massLawLossDb(
  densityKgPerM3: number,
  thicknessMeters: number,
): readonly [number, number, number] {
  const surfaceMass: number = densityKgPerM3 * thicknessMeters;
  const tl = (hz: number): number => {
    const product: number = surfaceMass * hz;
    if (product <= 0 || product === Infinity) return 0;
    const db: number = (20 * AutoMovieGeometryMath.log(product)) / Math.LN10 - 47;
    return db > 0 ? db : 0;
  };
  return [tl(LOSS_BANDS_HZ[0]), tl(LOSS_BANDS_HZ[1]), tl(LOSS_BANDS_HZ[2])];
}

/**
 * Resolve measured per-band sound transmission loss (dB at `[250, 1000, 4000]` Hz)
 * for a single physical material or `IAutoMovieModelSubstance`, or `null` when
 * the material is absent or unmeasured (#8846 / #9007).
 */
export function resolveMaterialTransmissionLossDb(
  material: AutoMovieModelMaterial | null | undefined,
  kind: "opening" | "wall",
): readonly [number, number, number] | null {
  if (material === null || material === undefined) return null;
  if (typeof material === "string") {
    return STANDARD_MATERIAL_LOSS_DB[material] ?? null;
  }
  const density: number | undefined = material.density?.value;
  if (density !== undefined && density > 0 && density < Infinity) {
    return massLawLossDb(
      density,
      kind === "opening" ? OPENING_LEAF_THICKNESS_M : SOLID_WALL_THICKNESS_M,
    );
  }
  if (typeof material.acoustic === "string") {
    return ACOUSTIC_CLASS_LOSS_DB[material.acoustic] ?? null;
  }
  if (
    material.acoustic !== undefined &&
    "density" in material.acoustic &&
    material.acoustic.density > 0 &&
    material.acoustic.density < Infinity
  ) {
    return massLawLossDb(
      material.acoustic.density,
      kind === "opening" ? OPENING_LEAF_THICKNESS_M : SOLID_WALL_THICKNESS_M,
    );
  }
  return null;
}

/**
 * Resolve measured construction transmission loss (dB at `[250, 1000, 4000]` Hz)
 * for one compiled wall face or composite opening fill (#8846 / #9007).
 *
 * For composite multi-material fills (`opening.fill`), computes the exact
 * area-weighted power-transmission equivalent loss across all filled parts.
 * Returns `undefined` when any required partition material is absent or
 * unmeasured so the caller can apply its authored fallback alongside a typed
 * advisory warning.
 */
export function resolveConstructionLossDb(edge: {
  readonly kind: "opening" | "wall";
  readonly spaceId: string;
  readonly targetId: string | null;
  readonly faceId: string;
  readonly faceMaterial?: AutoMovieModelMaterial | null;
  readonly opening?: IAutoMovieEnvironmentRoomFace.IOpening;
}): readonly [number, number, number] | undefined {
  if (edge.kind === "wall") {
    const measured = resolveMaterialTransmissionLossDb(edge.faceMaterial, "wall");
    return measured === null ? undefined : measured;
  }
  const fill = edge.opening?.fill;
  if (fill === undefined || fill.length === 0) return undefined;
  let totalArea: number = 0;
  let power0: number = 0;
  let power1: number = 0;
  let power2: number = 0;
  for (const part of fill) {
    if (part.area <= 0 || part.area === Infinity) continue;
    const partLoss = resolveMaterialTransmissionLossDb(part.material, "opening");
    if (partLoss === null) return undefined;
    totalArea += part.area;
    power0 += part.area * powBinary64(10, -partLoss[0] / 10);
    power1 += part.area * powBinary64(10, -partLoss[1] / 10);
    power2 += part.area * powBinary64(10, -partLoss[2] / 10);
  }
  if (totalArea <= 0) return undefined;
  const toDb = (powerSum: number): number => {
    const tau: number = Math.max(1e-12, Math.min(1, powerSum / totalArea));
    return (-10 * AutoMovieGeometryMath.log(tau)) / Math.LN10;
  };
  return [toDb(power0), toDb(power1), toDb(power2)];
}
