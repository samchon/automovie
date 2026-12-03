import type {
  IAutoMovieJointAxes,
  IAutoMovieJointAxesIssue,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

const CLINICAL_AXES: readonly ClinicalAxisName[] = [
  "flexion",
  "abduction",
  "twist",
];

/*
 * Length at or below which an axis names no direction.
 */
const MIN_AXIS_LENGTH: number = 1e-9;

/*
 * Largest absolute cosine two axes may have and still count as orthogonal.
 */
const MAX_AXIS_DOT: number = 1e-6;

/*
 * The axis pairs whose orthogonality is checked, reported on the second.
 */
const CLINICAL_AXIS_PAIRS: readonly (readonly [
  ClinicalAxisName,
  ClinicalAxisName,
])[] = [
  ["flexion", "abduction"],
  ["flexion", "twist"],
  ["abduction", "twist"],
];

type ClinicalAxisName = "flexion" | "abduction" | "twist";

export namespace jointAxes {
  /*
   * Admit a clinical axis basis and return its unit axes.
   */
  export function normalizeJointAxes(
    axes: IAutoMovieJointAxes,
    path: string,
    Refusal: new (message: string) => Error = Error,
  ): IAutoMovieJointAxes {
    const issues: IAutoMovieJointAxesIssue[] =
      jointAxes.validateJointAxesBasis(axes, path);
    if (issues.length !== 0) {
      const issue: IAutoMovieJointAxesIssue = issues[0]!;
      throw new Refusal(`${issue.path} ${issue.expected}`);
    }
    return {
      flexion: AutoMovieEngineVector3.normalize(axes.flexion),
      abduction: AutoMovieEngineVector3.normalize(axes.abduction),
      twist: AutoMovieEngineVector3.normalize(axes.twist),
      ...(axes.twistPlacement === undefined
        ? {}
        : { twistPlacement: axes.twistPlacement }),
      ...(axes.rotationOrder === undefined
        ? {}
        : { rotationOrder: axes.rotationOrder }),
    };
  }

  /*
   * Report clinical axis basis issues in diagnostic order.
   */
  export function validateJointAxesBasis(
    axes: IAutoMovieJointAxes,
    path: string,
  ): IAutoMovieJointAxesIssue[] {
    const issues: IAutoMovieJointAxesIssue[] = [];
    let usable: number = 0;

    for (const jointAxis of CLINICAL_AXES) {
      const length: number = AutoMovieEngineVector3.length(axes[jointAxis]);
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
        flexion: AutoMovieEngineVector3.normalize(axes.flexion),
        abduction: AutoMovieEngineVector3.normalize(axes.abduction),
        twist: AutoMovieEngineVector3.normalize(axes.twist),
      };
      for (const [a, b] of CLINICAL_AXIS_PAIRS)
        if (
          Math.abs(AutoMovieEngineVector3.dot(unit[a], unit[b])) > MAX_AXIS_DOT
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
}
