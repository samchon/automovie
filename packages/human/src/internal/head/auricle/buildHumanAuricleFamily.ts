import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanConicSectionLimb } from "../../conic/conic-section/humanConicSectionLimb";
import type { IHumanAuricleConchaFloorParams } from "./IHumanAuricleConchaFloorParams";
import type { IHumanAuricleParams } from "./IHumanAuricleParams";
import type { IHumanAuricleSuperiorTiltParams } from "./IHumanAuricleSuperiorTiltParams";
import { clampHumanAuricleReliefAtPole } from "./clampHumanAuricleReliefAtPole";
import { remapHumanAuricleRadiusRelief } from "./remapHumanAuricleRadiusRelief";
import { synthesizeHumanAuricleConchaPole } from "./synthesizeHumanAuricleConchaPole";
import { synthesizeHumanAuricleSuperiorTilt } from "./synthesizeHumanAuricleSuperiorTilt";

const CIRCULAR_SHOULDER: number = Math.SQRT2 - 1;

/**
 * Construct a ring-lofted auricle family (`IAutoMovieHumanConicLoft.IFamily`)
 * from injectable auricular parameters, remapping the terminal concha-floor
 * rings to the anatomical concha pole station and synthesizing a C2 concave
 * paraboloid floor relief so the concha bowl never bulges convexly at its pole.
 *
 * Basis: `Source` HM08 concentric ring-loft topology combined with `Derived`
 * affine terminal station remap, exact circular polar cap
 * (`shoulder = sqrt(2) - 1`), B-spline pole support clamping, and C2 concave
 * paraboloid floor synthesis (`synthesizeHumanAuricleConchaPole`). Outer ring
 * presets remain `Own` / `ESTIMATE` pending full parametric ear-ridge laws.
 */
export function buildHumanAuricleFamily(
  params: IHumanAuricleParams,
): IAutoMovieHumanConicLoft.IFamily {
  validateAuricleParams(params);
  const cf: IHumanAuricleConchaFloorParams = params.conchaFloor;
  const origKnots: readonly number[] = params.knots;
  const origLastKnot: number = origKnots.at(-1)!;
  const origSpan: number = origLastKnot - cf.blendStartStationMm;
  const capStart: number = cf.poleStationMm - cf.capLengthMm;
  const newSpan: number = capStart - cf.blendStartStationMm;

  function remapStation(s: number): number {
    return s <= cf.blendStartStationMm
      ? s
      : cf.blendStartStationMm +
          ((s - cf.blendStartStationMm) / origSpan) * newSpan;
  }

  function originalStationAt(s: number): number {
    return s <= cf.blendStartStationMm
      ? s
      : cf.blendStartStationMm +
          ((s - cf.blendStartStationMm) / newSpan) * origSpan;
  }

  const knots: number[] = origKnots.map(remapStation);
  const values: number[][] = params.values.map(
    (row: readonly number[]): number[] => [...row],
  );

  // Set the terminal knot section to an exact axisymmetric circle of radius `capRadiusMm`
  // so the polar micro-cap closes with bounded slope `2 * capLengthMm / capRadiusMm`.
  const lastIdx: number = knots.length - 1;
  const rCap: number = cf.capRadiusMm;
  values[0]![lastIdx] = rCap;
  values[1]![lastIdx] = 0;
  values[2]![lastIdx] = 0;
  values[3]![lastIdx] = rCap;
  values[4]![lastIdx] = -rCap;
  values[5]![lastIdx] = 0;
  values[6]![lastIdx] = 0;
  values[7]![lastIdx] = -rCap;
  values[8]![lastIdx] = CIRCULAR_SHOULDER;
  values[9]![lastIdx] = CIRCULAR_SHOULDER;
  values[10]![lastIdx] = CIRCULAR_SHOULDER;
  values[11]![lastIdx] = CIRCULAR_SHOULDER;

  const knotRadii: number[] = knots.map(
    (_: number, i: number): number =>
      (Math.abs(values[0]![i]!) +
        Math.abs(values[3]![i]!) +
        Math.abs(values[4]![i]!) +
        Math.abs(values[7]![i]!)) /
      4,
  );

  function radiusAtStation(s: number): number {
    if (s <= knots[0]!) return knotRadii[0]!;
    if (s >= cf.poleStationMm) return 0;
    if (s >= capStart) {
      const t: number = (cf.poleStationMm - s) / cf.capLengthMm;
      return rCap * Math.sqrt(Math.max(0, t));
    }
    let idx: number = 0;
    while (idx + 1 < knots.length - 1 && knots[idx + 1]! < s) ++idx;
    const sA: number = knots[idx]!;
    const sB: number = knots[idx + 1]!;
    const frac: number = (s - sA) / (sB - sA);
    return knotRadii[idx]! + frac * (knotRadii[idx + 1]! - knotRadii[idx]!);
  }

  const radiusRelief: IAutoMovieLoftRelief = remapHumanAuricleRadiusRelief(
    params.radiusRelief,
    originalStationAt,
    cf,
  );
  const heightRelief: IAutoMovieLoftRelief = clampHumanAuricleReliefAtPole(
    params.heightRelief,
    cf.poleStationMm,
  );
  const poleStartStationMm: number = firstAffectedStation(
    params.heightRelief,
    cf.poleStationMm,
    cf.blendStartStationMm,
  );
  const poleRelief: IAutoMovieLoftRelief = synthesizeHumanAuricleConchaPole(
    `${params.name}.pole`,
    params.poleAxis,
    params.heightRelief,
    heightRelief,
    radiusAtStation,
    originalStationAt,
    poleStartStationMm,
    cf,
  );

  const baseFamily: IAutoMovieHumanConicLoft.IFamily = {
    name: params.name,
    centres: params.centres.map(
      (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [p[0], p[1], p[2]],
    ),
    halves: [],
    up: [params.up[0], params.up[1], params.up[2]],
    layout: humanConicSectionLimb(0),
    knots,
    values,
    tips: [null, { from: capStart, tip: cf.poleStationMm, rings: cf.capRings }],
    pitch: params.pitch,
    turn: params.turn,
    reliefs: [radiusRelief, heightRelief, poleRelief],
  };
  if (params.superiorTilt === undefined) return baseFamily;
  const tiltRelief: IAutoMovieLoftRelief = synthesizeHumanAuricleSuperiorTilt(
    `${params.name}.tilt`,
    baseFamily,
    cf.poleStationMm,
    cf.capLengthMm,
    cf.blendStartStationMm,
    params.superiorTilt,
  );
  return {
    ...baseFamily,
    reliefs: [radiusRelief, heightRelief, poleRelief, tiltRelief],
  };
}

/**
 * Earliest station whose cubic B-spline support overlaps the first clamped row
 * of `relief`, bounded above by `blendStartStationMm` so `auricle.pole` enters
 * strictly where `clampedHeightRelief` still equals `originalHeightRelief`.
 */
function firstAffectedStation(
  relief: IAutoMovieLoftRelief,
  poleStationMm: number,
  blendStartStationMm: number,
): number {
  const s0: number = relief.stations.start;
  const s1: number = relief.stations.end;
  if (poleStationMm >= s1 || poleStationMm <= s0) return blendStartStationMm;
  const uPole: number = ((poleStationMm - s0) / (s1 - s0)) * (relief.rows - 3);
  const firstZeroRow: number = Math.min(
    relief.rows - 4,
    Math.max(0, Math.floor(uPole)),
  );
  const uUnaffected: number = Math.max(0, firstZeroRow - 3);
  const sUnaffected: number = s0 +
    (uUnaffected /
    (relief.rows -
    3)) * (s1 -
    s0);
  // Leave a 3-row entry margin before the first affected station.
  return Math.min(blendStartStationMm, Math.max(s0, sUnaffected - 0.1));
}

function validateAuricleParams(params: IHumanAuricleParams): void {
  if (params.centres.length < 2)
    throw new Error("auricle requires at least two path centres");
  if (params.knots.length < 3)
    throw new Error("auricle requires at least three section knots");
  for (let i: number = 1; i < params.knots.length; ++i) {
    if (!(params.knots[i]! > params.knots[i - 1]!))
      throw new Error("auricle knots must strictly increase");
  }
  if (params.values.length !== 12)
    throw new Error("auricle limb(0) layout requires exactly 12 value rows");
  for (const row of params.values) {
    if (row.length !== params.knots.length)
      throw new Error("auricle value rows must match knot count");
  }
  if (!(params.pitch > 0 && params.turn > 0))
    throw new Error("auricle requires positive pitch and turn limits");
  const cf: IHumanAuricleConchaFloorParams = params.conchaFloor;
  if (!(cf.capLengthMm > 0 && cf.capRadiusMm > 0))
    throw new Error(
      "auricle concha floor requires positive capLengthMm and capRadiusMm",
    );
  if (!Number.isInteger(cf.capRings) || cf.capRings < 2)
    throw new Error("auricle concha floor requires integer capRings >= 2");
  if (
    !(
      cf.blendStartStationMm > params.knots[0]! &&
      cf.blendStartStationMm < cf.coreStartStationMm &&
      cf.coreStartStationMm < cf.poleStationMm - cf.capLengthMm
    )
  )
    throw new Error(
      "auricle concha floor requires blendStart < coreStart < poleStation - capLength",
    );
  if (!(cf.blendStartStationMm < params.knots.at(-1)!))
    throw new Error(
      "auricle blendStartStationMm must lie before the last authored knot",
    );
  if (cf.bowlCurvaturePerMm < 0)
    throw new Error(
      "auricle concha floor bowlCurvaturePerMm must be non-negative",
    );
  if (
    cf.tangentPlaneCoupling !== undefined &&
    !(cf.tangentPlaneCoupling >= 0 && cf.tangentPlaneCoupling <= 1)
  )
    throw new Error(
      "auricle concha floor tangentPlaneCoupling must lie in [0, 1]",
    );
  if (
    !Number.isInteger(cf.poleReliefRows) ||
    cf.poleReliefRows < 8 ||
    !Number.isInteger(cf.poleReliefColumns) ||
    cf.poleReliefColumns < 8
  )
    throw new Error("auricle concha pole relief requires rows and columns >= 8");
  if (params.superiorTilt !== undefined) {
    validateSuperiorTiltParams(params.superiorTilt, cf.blendStartStationMm);
  }
}

function validateSuperiorTiltParams(
  tilt: IHumanAuricleSuperiorTiltParams,
  blendStartStationMm: number,
): void {
  if (
    !(
      Number.isFinite(tilt.targetVerticalTiltRad) &&
      tilt.targetVerticalTiltRad >= 0 &&
      tilt.targetVerticalTiltRad < Math.PI / 2
    )
  )
    throw new Error(
      "auricle superior tilt requires targetVerticalTiltRad in [0, pi/2)",
    );
  if (
    !(
      tilt.rootStationMm < tilt.entryStartStationMm &&
      tilt.entryStartStationMm < tilt.entryEndStationMm &&
      tilt.entryEndStationMm < tilt.exitStartStationMm &&
      tilt.exitStartStationMm < tilt.exitEndStationMm &&
      tilt.exitEndStationMm <= blendStartStationMm
    )
  )
    throw new Error(
      "auricle superior tilt requires root < entryStart < entryEnd < exitStart < exitEnd <= blendStart",
    );
  if (
    !(
      Number.isFinite(tilt.maxProtrusionFraction) &&
      tilt.maxProtrusionFraction > 0 &&
      tilt.maxProtrusionFraction < 1
    )
  )
    throw new Error(
      "auricle superior tilt requires maxProtrusionFraction in (0, 1)",
    );
  if (
    Math.hypot(tilt.medialAxis[0], tilt.medialAxis[1], tilt.medialAxis[2]) === 0
  )
    throw new Error("auricle superior tilt requires non-zero medialAxis");
  if (
    !Number.isInteger(tilt.rows) ||
    tilt.rows < 8 ||
    !Number.isInteger(tilt.columns) ||
    tilt.columns < 8
  )
    throw new Error("auricle superior tilt relief requires rows and columns >= 8");
}
