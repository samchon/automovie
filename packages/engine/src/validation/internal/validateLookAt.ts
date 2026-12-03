import type {
  IAutoMovieLookAt,
  IAutoMovieViolationAppendRangeSink,
} from "@automovie/interface";
import {
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import type { AutoMovieLookAtRange } from "./AutoMovieLookAtRange";
import { EYES } from "./EYES";
import { negativeReach } from "./negativeReach";
import { positiveReach } from "./positiveReach";
import { RANGES } from "./RANGES";

/**
 * Admit a model's gaze declaration against its skeleton.
 *
 * An `"expression"` gaze needs nothing. A `"bone"` gaze needs a skeleton that
 * declares `leftEye` and `rightEye`, and each range finite and at least `0`.
 * Each range must also fit both eyes' range of motion in its direction, read
 * from the bone's constraint or the default humanoid table: down is positive
 * flexion and up negative; toward the model's left is positive twist, which
 * is outward for the left eye and inward for the right. An axis the
 * constraint declares immobile (`null`) holds only `0`, and an eye with no
 * constraint at all bounds nothing. Every other `type` is refused.
 *
 * @param lookAt The model's gaze declaration.
 * @param skeleton The model's rig, or `null` for an unrigged model.
 * @param path Diagnostic path of `lookAt`.
 * @param collector Receives the violations.
 */
export function validateLookAt(
  lookAt: IAutoMovieLookAt,
  skeleton: IAutoMovieSkeleton | null,
  path: string,
  collector: IAutoMovieViolationAppendRangeSink,
): void {
  if (lookAt.type === "expression") return;

  for (const range of RANGES)
    collector.range(`${path}.${range}`, lookAt[range], 0, Infinity, `${range}`);

  for (const eye of EYES) {
    const bone: IAutoMovieBone | undefined = skeleton?.bones.find(
      (entry: IAutoMovieBone): boolean => entry.bone === eye,
    );
    if (bone === undefined) {
      collector.push(
        "type",
        `${path}.type`,
        `a "bone" lookAt turns the eye bones, but the model's skeleton declares no ${eye}`,
        lookAt.type,
      );
      continue;
    }
    const constraint: IAutoMovieJointConstraint | null =
      AutoMovieEngineKinematics.getConstraint(eye, bone.constraint);
    if (constraint === null) continue;
    const left: boolean = eye === "leftEye";
    const limits: Record<AutoMovieLookAtRange, number> = {
      verticalDown: positiveReach(constraint.flexion),
      verticalUp: negativeReach(constraint.flexion),
      horizontalOuter: left
        ? positiveReach(constraint.twist)
        : negativeReach(constraint.twist),
      horizontalInner: left
        ? negativeReach(constraint.twist)
        : positiveReach(constraint.twist),
    };
    for (const range of RANGES)
      if (lookAt[range] > limits[range])
        collector.push(
          "range",
          `${path}.${range}`,
          `${range} turns ${eye} ${lookAt[range]} degrees, beyond the ${limits[range]} degrees its range of motion allows in that direction`,
          lookAt[range],
        );
  }
}
