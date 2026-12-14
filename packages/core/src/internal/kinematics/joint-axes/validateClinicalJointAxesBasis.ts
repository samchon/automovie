import type {
  IAutoMovieJointAxes,
  IAutoMovieJointAxesIssue,
  IAutoMovieVector3,
} from "@automovie/interface";

import { dot as dotVector3 } from "../../vectors/vector3/dot";
import { length as lengthVector3 } from "../../vectors/vector3/length";
import { normalize as normalizeVector3 } from "../../vectors/vector3/normalize";
import { CLINICAL_AXES } from "./CLINICAL_AXES";
import { CLINICAL_AXIS_PAIRS } from "./CLINICAL_AXIS_PAIRS";
import type { ClinicalAxisName } from "./ClinicalAxisName";
import { MAX_AXIS_DOT } from "./MAX_AXIS_DOT";
import { MIN_AXIS_LENGTH } from "./MIN_AXIS_LENGTH";

/**
 * Report clinical axis basis issues in diagnostic order.
 */
export function validateClinicalJointAxesBasis(
  axes: IAutoMovieJointAxes,
  path: string,
): IAutoMovieJointAxesIssue[] {
  const issues: IAutoMovieJointAxesIssue[] = [];
  let usable: number = 0;

  for (const jointAxis of CLINICAL_AXES) {
    const length: number = lengthVector3(axes[jointAxis]);
    if (length <= MIN_AXIS_LENGTH)
      issues.push({
        path: `${path}.${jointAxis}`,
        expected: "must have non-zero length",
        value: axes[jointAxis],
      });
    else ++usable;
  }

  if (usable === CLINICAL_AXES.length) {
    const unit: Record<ClinicalAxisName, IAutoMovieVector3> = {
      flexion: normalizeVector3(axes.flexion),
      abduction: normalizeVector3(axes.abduction),
      twist: normalizeVector3(axes.twist),
    };
    for (const [a, b] of CLINICAL_AXIS_PAIRS)
      if (
        Math.abs(dotVector3(unit[a], unit[b])) > MAX_AXIS_DOT
      )
        issues.push({
          path: `${path}.${b}`,
          expected: `${a} and ${b} axes must be orthogonal`,
          value: { [a]: axes[a], [b]: axes[b] },
        });
  }

  if (
    axes.twistPlacement !== undefined &&
    axes.twistPlacement !== "proximal" &&
    axes.twistPlacement !== "distal"
  )
    issues.push({
      path: `${path}.twistPlacement`,
      expected: `must be "proximal" or "distal", but was ${String(axes.twistPlacement)}`,
      value: axes.twistPlacement,
    });

  if (
    axes.rotationOrder !== undefined &&
    axes.rotationOrder !== "flexion-abduction-twist"
  )
    issues.push({
      path: `${path}.rotationOrder`,
      expected: `must be "flexion-abduction-twist", but was ${String(axes.rotationOrder)}`,
      value: axes.rotationOrder,
    });
  else if (
    axes.rotationOrder === "flexion-abduction-twist" &&
    axes.twistPlacement === "proximal"
  )
    issues.push({
      path: `${path}.twistPlacement`,
      expected: 'must be "distal" or omitted for flexion-abduction-twist',
      value: axes.twistPlacement,
    });

  return issues;
}
