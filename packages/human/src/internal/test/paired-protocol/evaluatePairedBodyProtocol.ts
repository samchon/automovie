import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanError,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanSurveyPrior,
} from "@automovie/interface";

import { resolveHumanParameters } from "../../parameter-resolution/resolveHumanParameters";
import type { IPairedBodyComparisonReport } from "./IPairedBodyComparisonReport";
import type { IPairedBodyReferenceRecord } from "./IPairedBodyReferenceRecord";
import type { IPairedBodyRejection } from "./IPairedBodyRejection";
import { admitPairedBodyReference } from "./admitPairedBodyReference";
import { alignPairedLandmarksRigid } from "./alignPairedLandmarksRigid";
import { measureBidirectionalDistanceMm } from "./measureBidirectionalDistanceMm";

/**
 * Evaluate a paired reference record against independently resolved Human
 * parameters from common targets and separately from achieved values (#9086).
 *
 * Preserves observed, inferred, defaulted, missing and corrected values
 * separately, aligns landmarks strictly rigidly (`scale = 1`, `det(R) = +1`),
 * and reports unmatched head, joint, weight and expression semantics explicitly.
 */
export function evaluatePairedBodyProtocol(
  record: IPairedBodyReferenceRecord,
  head: IAutoMovieHumanHeadIdentity,
  humanSurface?: {
    readonly landmarksMm: Readonly<Record<string, AutoMovieVector3Tuple>>;
    readonly contoursMm: IPairedBodyReferenceRecord["contours"];
    readonly posture: IPairedBodyReferenceRecord["frame"]["posture"];
    readonly comparisonKind: IPairedBodyReferenceRecord["provenance"]["comparisonKind"];
  },
  options?: {
    readonly expectedPosture?: "A" | "T" | "bind";
    readonly expectedComparisonKind?: "targetDriven" | "achievedDriven" | "presetRemeasured";
  },
): IPairedBodyComparisonReport {
  const admitted = admitPairedBodyReference(record, options);
  const rejections: IPairedBodyRejection[] = [...admitted.rejections];
  const prior: IAutoMovieHumanSurveyPrior = {
    type: "mass",
    massKg: record.massKg,
    ageYears: record.ageYears,
  };

  const targetResolved = resolveHumanParameters(
    { body: { anatomy: admitted.targetAnatomy }, head },
    prior,
  );
  const achievedResolved = resolveHumanParameters(
    { body: { anatomy: admitted.achievedAnatomy }, head },
    prior,
  );

  if (!targetResolved.success) {
    rejections.push({
      code: "conversionError",
      field: "targetAnatomy",
      detail: `Target-driven Human conversion failed: ${targetResolved.errors.map((e: IAutoMovieHumanError): string => `${e.path}: ${e.reason}`).join("; ")}`,
    });
  } else if (targetResolved.value === null) {
    rejections.push({
      code: "conversionError",
      field: "targetAnatomy",
      detail: "Target-driven Human conversion returned no resolved parameters.",
    });
  }
  if (!achievedResolved.success) {
    rejections.push({
      code: "conversionError",
      field: "achievedAnatomy",
      detail: `Achieved-driven Human conversion failed: ${achievedResolved.errors.map((e: IAutoMovieHumanError): string => `${e.path}: ${e.reason}`).join("; ")}`,
    });
  } else if (achievedResolved.value === null) {
    rejections.push({
      code: "conversionError",
      field: "achievedAnatomy",
      detail: "Achieved-driven Human conversion returned no resolved parameters.",
    });
  }

  const observed: Record<string, number> = {};
  const inferred: Record<string, number> = {};
  const defaulted: Record<string, number> = {};
  const missing: string[] = [];
  const corrected: Record<string, number> = {};
  const targetDrivenHumanMeasures: Record<string, number> = {};
  const achievedDrivenHumanMeasures: Record<string, number> = {};

  if (targetResolved.value !== null) {
    for (const [k, v] of Object.entries(targetResolved.value.estimate.observed)) {
      if (typeof v === "number") observed[k] = v;
    }
    for (const item of targetResolved.value.estimate.inferred) {
      inferred[item.key] = item.value;
    }
    for (const item of targetResolved.value.estimate.missing) {
      missing.push(item.key);
    }
    for (const [k, v] of Object.entries(targetResolved.value.measures)) {
      if (typeof v !== "number") continue;
      targetDrivenHumanMeasures[k] = v;
      if (!Object.hasOwn(observed, k) && !Object.hasOwn(inferred, k)) {
        defaulted[k] = v;
      } else if (Object.hasOwn(observed, k) && Math.abs(v - observed[k]!) > 1e-6) {
        corrected[k] = v;
      }
    }
  }
  if (achievedResolved.value !== null) {
    for (const [k, v] of Object.entries(achievedResolved.value.measures)) {
      if (typeof v === "number") achievedDrivenHumanMeasures[k] = v;
    }
  }

  const tapeResidualsMm: Record<
    string,
    {
      readonly targetMm: number;
      readonly achievedMm: number;
      readonly humanFromTargetsMm: number;
      readonly humanFromAchievedMm: number;
    }
  > = {};
  for (let i: number = 0; i < admitted.mappedFields.length; ++i) {
    const item = admitted.mappedFields[i]!;
    const target = targetDrivenHumanMeasures[item.field];
    const achieved = achievedDrivenHumanMeasures[item.field];
    if (target === undefined || achieved === undefined) {
      rejections.push({
        code: "conversionError", field: item.field,
        detail: "One of the two Human fits did not produce this measurement.",
      });
      continue;
    }
    tapeResidualsMm[item.field] = {
      targetMm: item.targetMm,
      achievedMm: item.achievedMm,
      humanFromTargetsMm: target,
      humanFromAchievedMm: achieved,
    };
  }

  let rigidAlignment: IPairedBodyComparisonReport["rigidAlignment"] = null;
  let bidirectionalDistanceMm: IPairedBodyComparisonReport["bidirectionalDistanceMm"] = null;
  const distances: IPairedBodyComparisonReport["contourDistancesMm"][number][] = [];

  if (humanSurface !== undefined) {
    if (humanSurface.posture !== record.frame.posture) rejections.push({
      code: "postureMismatch", field: "humanSurface.posture",
      detail: "Compare both surfaces in the same posture.",
    });
    if (humanSurface.comparisonKind !== record.provenance.comparisonKind) rejections.push({
      code: "presetMixedWithTargetDriven", field: "humanSurface.comparisonKind",
      detail: "Construct the Human surface from the same measurement source as the declared trial.",
    });
    const scale: number = record.frame.unit === "cm" ? 10 : 1;
    const sharedNames: string[] = Object.keys(record.landmarks).filter((k) =>
      Object.hasOwn(humanSurface.landmarksMm, k),
    );
    if (sharedNames.length >= 3) {
      const refPtsMm: AutoMovieVector3Tuple[] = sharedNames.map((k) => {
        const pt = record.landmarks[k]!;
        return [pt[0] * scale, pt[1] * scale, pt[2] * scale];
      });
      const humanPtsMm: AutoMovieVector3Tuple[] = sharedNames.map(
        (k) => humanSurface.landmarksMm[k]!,
      );
      if (spansPlane(refPtsMm) && spansPlane(humanPtsMm)) {
        const fit = alignPairedLandmarksRigid(refPtsMm, humanPtsMm);
        rigidAlignment = {
          rmsErrorMm: fit.rmsErrorMm,
          rotationDeterminant: fit.rotationDeterminant,
          scaleFactor: 1,
          translationMm: fit.translation,
        };
        // Match sites before proximity. A nearby contour on the opposite
        // side must never hide a missing or displaced anatomical section.
        for (const { feature, side, points, normals } of record.contours) {
          const matches = humanSurface.contoursMm.filter((c) => c.feature === feature && c.side === side);
          if (matches.length !== 1 || matches[0]!.points.length < 3 || points.length < 3 ||
              distances.some((c) => c.feature === feature && c.side === side)) continue;
          const human = matches[0]!;
          const valid = (values: typeof normals, count: number) =>
            values?.length === count && values.every((n) => n.every(Number.isFinite) && Math.hypot(...n) > 0);
          if (!points.every((p) => p.every(Number.isFinite)) ||
              !human.points.every((p) => p.every(Number.isFinite)) ||
              (normals && !valid(normals, points.length)) ||
              (human.normals && !valid(human.normals, human.points.length))) continue;
          if (!record.provenance.syntheticControl && (!normals || !human.normals))
            rejections.push({
              code: "missingSurface", field: `${feature}.${side}.normals`,
              detail: "Supply the measured outward normals on both surfaces.",
            });
          const aligned = points.map(([x, y, z]) => fit.transformPoint([x * scale, y * scale, z * scale]));
          const directions = normals?.map(([x, y, z]): AutoMovieVector3Tuple => {
            const component = (i: number) => {
              const row = fit.rotation[i]!;
              return row[0] * x + row[1] * y + row[2] * z;
            };
            return [component(0), component(1), component(2)];
          });
          distances.push({
            feature, side, ...measureBidirectionalDistanceMm(aligned, human.points, directions, human.normals),
          });
        }
        if (distances.length && distances.length === record.contours.length &&
            distances.length === humanSurface.contoursMm.length) {
          bidirectionalDistanceMm = {
            refToHumanMax: Math.max(...distances.map((d) => d.refToHumanMax)),
            humanToRefMax: Math.max(...distances.map((d) => d.humanToRefMax)),
            symmetricMean: distances.reduce((sum, d) => sum + d.symmetricMean, 0) / distances.length,
          };
        }
      }
    }
  }
  if (!rigidAlignment) rejections.push({
    code: "missingLandmarks", field: "landmarks",
    detail: "Both surfaces need three shared, non-collinear landmarks for rigid alignment.",
  });
  if (!bidirectionalDistanceMm) rejections.push({
    code: "missingSurface", field: "contours",
    detail: "The reference and independently constructed Human need matched nonempty contours.",
  });

  const nonExternalRejections: readonly IPairedBodyRejection[] = rejections.filter(
    (r) => r.code !== "missingReference",
  );
  const verified: boolean =
    rejections.length === 0 &&
    record.provenance.licensedReferencePresent &&
    record.provenance.achievedContoursPresent &&
    record.provenance.syntheticControl !== true;
  const syntheticControlPassed: boolean =
    record.provenance.syntheticControl === true && nonExternalRejections.length === 0;

  return {
    verified,
    syntheticControlPassed,
    comparisonKind: record.provenance.comparisonKind,
    rejections,
    measurementBuckets: {
      observed,
      inferred,
      defaulted,
      missing,
      corrected,
    },
    targetDrivenHumanMeasures,
    achievedDrivenHumanMeasures,
    rigidAlignment,
    bidirectionalDistanceMm,
    contourDistancesMm: distances,
    tapeResidualsMm,
    unmatchedSemantics: [...record.unmatchedSemantics],
  };
}

/** Rotation about a line is unconstrained when all landmarks lie on that line. */
function spansPlane(points: readonly AutoMovieVector3Tuple[]): boolean {
  if (!points.every((point) => point.every(Number.isFinite))) return false;
  const [x, y, z] = points[0]!;
  const next = points.find((p) => p[0] !== x || p[1] !== y || p[2] !== z);
  if (!next) return false;
  const a = next[0] - x;
  const b = next[1] - y;
  const c = next[2] - z;
  return points.some(([px, py, pz]) =>
    a * (py - y) !== b * (px - x) || b * (pz - z) !== c * (py - y) ||
    c * (px - x) !== a * (pz - z));
}
