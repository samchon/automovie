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
  if (!record.provenance.achievedContoursPresent || record.contours.length === 0) {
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
  if (Math.abs(record.frame.unitToMmScale - expectedScale) > 1e-9) {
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
  if (record.frame.rootTransform.length === 16) {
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
      }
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
