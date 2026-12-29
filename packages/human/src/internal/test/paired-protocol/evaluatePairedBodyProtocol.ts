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
    readonly contourPointsMm: readonly AutoMovieVector3Tuple[];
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
    tapeResidualsMm[item.field] = {
      targetMm: item.targetMm,
      achievedMm: item.achievedMm,
      humanFromTargetsMm: targetDrivenHumanMeasures[item.field] ?? 0,
      humanFromAchievedMm: achievedDrivenHumanMeasures[item.field] ?? 0,
    };
  }

  let rigidAlignment: IPairedBodyComparisonReport["rigidAlignment"] = null;
  let bidirectionalDistanceMm: IPairedBodyComparisonReport["bidirectionalDistanceMm"] = null;

  if (humanSurface !== undefined) {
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
      const fit = alignPairedLandmarksRigid(refPtsMm, humanPtsMm);
      rigidAlignment = {
        rmsErrorMm: fit.rmsErrorMm,
        rotationDeterminant: fit.rotationDeterminant,
        scaleFactor: 1,
        translationMm: fit.translation,
      };
      const refContourMm: AutoMovieVector3Tuple[] = record.contours.flatMap((c) =>
        c.points.map((pt): AutoMovieVector3Tuple =>
          fit.transformPoint([pt[0] * scale, pt[1] * scale, pt[2] * scale]),
        ),
      );
      if (refContourMm.length > 0 && humanSurface.contourPointsMm.length > 0) {
        bidirectionalDistanceMm = measureBidirectionalDistanceMm(
          refContourMm,
          humanSurface.contourPointsMm,
        );
      }
    }
  }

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
    tapeResidualsMm,
    unmatchedSemantics: [...record.unmatchedSemantics],
  };
}
