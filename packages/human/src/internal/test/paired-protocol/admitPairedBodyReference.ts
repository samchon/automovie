import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanBodyAnthropometry,
} from "@automovie/interface";

import { HUMAN_BODY_ANATOMY_TAPE_FIELD } from "../../body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_TAPE_FIELD";
import type { IPairedBodyRejection } from "./IPairedBodyRejection";
import type { IPairedBodyReferenceRecord } from "./IPairedBodyReferenceRecord";

const SHOULDER_SITE_BY_FIELD: Readonly<Record<string, string>> = {
  biacromialBreadth: "biacromial",
  bideltoidBreadth: "bideltoid",
};

/**
 * Independently admit a paired reference record before matching measurements or
 * surfaces.
 *
 * Verifies cm-to-mm scale, handedness, posture, constraint activation, absence
 * of silent clamping, unambiguous shoulder site definitions and absence of
 * duplicate tapes.
 */
export function admitPairedBodyReference(
  record: IPairedBodyReferenceRecord,
  options?: {
    readonly expectedPosture?: "A" | "T" | "bind";
    readonly expectedComparisonKind?: "targetDriven" | "achievedDriven" | "presetRemeasured";
  },
): {
  readonly rejections: readonly IPairedBodyRejection[];
  readonly targetAnatomy: Partial<IAutoMovieHumanBodyAnatomy>;
  readonly achievedAnatomy: Partial<IAutoMovieHumanBodyAnatomy>;
  readonly mappedFields: readonly {
    readonly controlName: string;
    readonly field: keyof IAutoMovieHumanBodyAnatomy;
    readonly targetMm: number;
    readonly achievedMm: number;
  }[];
} {
  const rejections: IPairedBodyRejection[] = [];
  const targetAnatomy: Record<string, number | "female" | "male"> = {
    sex: record.sex,
    stature: record.statureMm,
  };
  const achievedAnatomy: Record<string, number | "female" | "male"> = {
    sex: record.sex,
    stature: record.statureMm,
  };
  const mappedFields: {
    readonly controlName: string;
    readonly field: keyof IAutoMovieHumanBodyAnatomy;
    readonly targetMm: number;
    readonly achievedMm: number;
  }[] = [];

  if (!record.provenance.authorized || !record.provenance.licensedReferencePresent) {
    rejections.push({
      code: "missingReference",
      field: "provenance.licensedReferencePresent",
      detail: "No authorized local licensed editable adult reference is present; paired claim remains unverified.",
    });
  }
  const provenance = record.provenance;
  if (!(record.ageYears >= 18) || [
    provenance.engine, provenance.engineVersion, provenance.rigVersion,
    provenance.identityVersion, provenance.detailLevel,
  ].some((value) => !value.trim()) || (!provenance.syntheticControl &&
    provenance.comparisonKind !== "presetRemeasured" &&
    (!provenance.pluginVersion?.trim() || provenance.heightScaling === undefined ||
      provenance.conformedToTargetMesh !== false))) {
    rejections.push({
      code: "missingProvenance", field: "provenance",
      detail: "Pin an adult identity, solver, rig, detail and independent evaluation settings.",
    });
  }
  if (!record.provenance.achievedContoursPresent || record.contours.length === 0 ||
      record.contours.some((c) => !c.feature.trim() || c.points.length < 3)) {
    rejections.push({
      code: "missingContours",
      field: "provenance.achievedContoursPresent",
      detail: "Achieved physical contours are absent; paired surface claim remains unverified.",
    });
  }
  if (
    options?.expectedComparisonKind !== undefined &&
    record.provenance.comparisonKind !== options.expectedComparisonKind
  ) {
    rejections.push({
      code: "presetMixedWithTargetDriven",
      field: "provenance.comparisonKind",
      detail: `Comparison kind "${record.provenance.comparisonKind}" cannot be mixed with "${options.expectedComparisonKind}".`,
    });
  }
  if (
    options?.expectedPosture !== undefined &&
    record.frame.posture !== options.expectedPosture
  ) {
    rejections.push({
      code: "postureMismatch",
      field: "frame.posture",
      detail: `Reference posture "${record.frame.posture}" does not match expected posture "${options.expectedPosture}".`,
    });
  }
  const expectedScale: number = record.frame.unit === "cm" ? 10 : 1;
  const spans = new Set<string>();
  for (const { between: [from, to], lengthMm, toleranceMm } of record.scaleChecks) {
    const a = record.landmarks[from];
    const b = record.landmarks[to];
    const measured = a && b
      ? expectedScale * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
      : NaN;
    if (lengthMm > 0 && measured > 0 && toleranceMm >= 0 &&
        Math.abs(measured - lengthMm) <= toleranceMm) spans.add([from, to].sort().join("/"));
    else rejections.push({
      code: "unitConversionMismatch", field: `landmarks.${from}.${to}`,
      detail: `Exported distance ${measured} mm disagrees with ${lengthMm} ± ${toleranceMm} mm.`,
    });
  }
  if (spans.size < 2) rejections.push({
    code: "unitConversionMismatch", field: "scaleChecks",
    detail: "Two different measured landmark spans must confirm the export scale.",
  });
  if (!(Math.abs(record.frame.unitToMmScale - expectedScale) <= 1e-9)) {
    rejections.push({
      code: "unitConversionMismatch",
      field: "frame.unitToMmScale",
      detail: `Expected unitToMmScale ${expectedScale} for unit "${record.frame.unit}", got ${record.frame.unitToMmScale}.`,
    });
  }
  if (record.frame.handedness !== "rightHanded") {
    rejections.push({
      code: "handednessMismatch",
      field: "frame.handedness",
      detail: `Reference frame handedness "${record.frame.handedness}" requires explicit reflection before comparison.`,
    });
  }
  if (record.frame.rootTransform.length !== 16 || record.frame.forwardAxis === record.frame.upAxis) {
    rejections.push({
      code: "nonRigidFrame", field: "frame",
      detail: "A neutral frame needs distinct forward and up axes and a four-by-four root transform.",
    });
  } else {
    const m = record.frame.rootTransform;
    const det: number =
      m[0]! * (m[5]! * m[10]! - m[6]! * m[9]!) -
      m[4]! * (m[1]! * m[10]! - m[2]! * m[9]!) +
      m[8]! * (m[1]! * m[6]! - m[2]! * m[5]!);
    if (det <= 0) {
      rejections.push({
        code: "handednessMismatch",
        field: "frame.rootTransform",
        detail: `Reference root transform has non-positive orientation determinant ${det.toFixed(6)}.`,
      });
    }
    // A positive determinant still admits shear or compensating axis scales.
    let rigid = m[3] === 0 && m[7] === 0 && m[11] === 0 && m[15] === 1;
    for (let i = 0; i < 12; i += 4)
      for (let j = 0; j <= i; j += 4) {
        const dot = m[i]! * m[j]! + m[i + 1]! * m[j + 1]! + m[i + 2]! * m[j + 2]!;
        rigid &&= Math.abs(dot - (i === j ? 1 : 0)) <= 1e-9;
      }
    if (!rigid) rejections.push({
      code: "nonRigidFrame", field: "frame.rootTransform",
      detail: "The root transform changes scale, angle or homogeneous weight.",
    });
  }

  const seenFields: Set<string> = new Set();
  for (let i: number = 0; i < record.constraints.length; ++i) {
    const c = record.constraints[i]!;
    if (!c.active) {
      rejections.push({
        code: "inactivePin",
        field: c.name,
        detail: `Constraint "${c.name}" is inactive/disabled and cannot certify a paired match.`,
      });
      continue;
    }
    if (
      ![c.target, c.readbackTarget, c.min, c.max, c.achieved].every(Number.isFinite) ||
      c.target < c.min - 1e-9 ||
      c.target > c.max + 1e-9 ||
      Math.abs(c.readbackTarget - c.target) > 1e-6
    ) {
      rejections.push({
        code: "clampedTarget",
        field: c.name,
        detail: `Constraint "${c.name}" was clamped or out of range (target ${c.target}, readback ${c.readbackTarget}, range [${c.min}, ${c.max}]).`,
      });
      continue;
    }

    const mappedField: keyof IAutoMovieHumanBodyAnatomy | null = resolveAnatomyField(c.name);
    if (mappedField === null) {
      if (c.name === "acrossShoulder" || c.siteDefinition === "acrossShoulder") {
        rejections.push({
          code: "mismatchedShoulderDefinition",
          field: c.name,
          detail: `Shoulder control "${c.name}" ("${c.siteDefinition}") cannot be silently equated to biacromial or bideltoid breadth.`,
        });
      } else rejections.push({
        code: "unmappedControl", field: c.name,
        detail: `No homologous Human measurement for ${c.name} at ${c.siteDefinition}.`,
      });
      continue;
    }

    const requiredShoulderSite: string | undefined = SHOULDER_SITE_BY_FIELD[mappedField];
    if (requiredShoulderSite !== undefined && c.siteDefinition !== requiredShoulderSite) {
      rejections.push({
        code: "mismatchedShoulderDefinition",
        field: c.name,
        detail: `Field "${mappedField}" requires site definition "${requiredShoulderSite}", got "${c.siteDefinition}".`,
      });
      continue;
    }

    // The current tape adapter has one value per field. A unilateral
    // observation cannot supply an absent contralateral observation.
    const site = requiredShoulderSite ?? (mappedField === "waistCircumference" ? "naturalWaist" : mappedField);
    if (c.side !== "midline" || (c.siteDefinition !== site && c.siteDefinition !== mappedField)) {
      rejections.push({
        code: "unmappedControl", field: c.name,
        detail: `Expected a shared measure of ${site}, received ${c.side} at "${c.siteDefinition}".`,
      });
      continue;
    }
    if (seenFields.has(mappedField)) {
      rejections.push({
        code: "duplicateTape",
        field: mappedField,
        detail: `Anatomy field "${mappedField}" was supplied more than once (duplicate control "${c.name}").`,
      });
      continue;
    }
    seenFields.add(mappedField);

    const scale: number = c.unit === "cm" ? 10 : 1;
    const targetMm: number = c.target * scale;
    const achievedMm: number = c.achieved * scale;
    targetAnatomy[mappedField] = targetMm;
    achievedAnatomy[mappedField] = achievedMm;
    mappedFields.push({ controlName: c.name, field: mappedField, targetMm, achievedMm });
  }

  if (!mappedFields.length) rejections.push({
    code: "unmappedControl", field: "constraints",
    detail: "No independently measured control has a matching anatomical site.",
  });
  return {
    rejections,
    targetAnatomy: targetAnatomy as Partial<IAutoMovieHumanBodyAnatomy>,
    achievedAnatomy: achievedAnatomy as Partial<IAutoMovieHumanBodyAnatomy>,
    mappedFields,
  };
}

function resolveAnatomyField(
  name: string,
): keyof IAutoMovieHumanBodyAnatomy | null {
  if (Object.hasOwn(HUMAN_BODY_ANATOMY_TAPE_FIELD, name)) {
    return HUMAN_BODY_ANATOMY_TAPE_FIELD[
      name as IAutoMovieHumanBodyAnthropometry.TapeControl
    ];
  }
  const direct: ReadonlySet<string> = new Set([
    "chestBreadth",
    "chestDepth",
    "waistBreadth",
    "waistDepth",
    "hipBreadth",
    "buttockDepth",
    "biacromialBreadth",
    "bideltoidBreadth",
    "chestCircumference",
    "underbustCircumference",
    "waistCircumference",
    "hipCircumference",
    "thighCircumference",
    "calfCircumference",
    "upperArmCircumference",
    "forearmCircumference",
    "wristCircumference",
    "neckCircumference",
    "neckBaseCircumference",
    "inseam",
  ]);
  return direct.has(name) ? (name as keyof IAutoMovieHumanBodyAnatomy) : null;
}
