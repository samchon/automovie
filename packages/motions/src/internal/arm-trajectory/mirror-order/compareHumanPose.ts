import { AutoMovieEngineText } from "@automovie/engine";
import type { IAutoMovieJointPose, IAutoMoviePose } from "@automovie/interface";

import { compareAbsentFirst } from "../../total-order/compareAbsentFirst";
import { compareLexicographic } from "../../total-order/compareLexicographic";
import { compareTotalQuaternion } from "../../total-order/compareTotalQuaternion";
import { compareTotalVector3 } from "../../total-order/compareTotalVector3";
import { compareHumanJointPose } from "./compareHumanJointPose";

/**
 * Two poses in total order: the root, none first, by its translation then its
 * rotation; then the joints in bone name order, so their listing does not
 * count.
 * Parameter a: The first pose.
 * Parameter b: The second pose.
 * Returns: -1 where `a` is first, 1 where `b` is, 0 where they are the same.
 */
export function compareHumanPose(a: IAutoMoviePose, b: IAutoMoviePose): number {
  const root: number = compareAbsentFirst(
    a.root ?? undefined,
    b.root ?? undefined,
    (
      x: NonNullable<IAutoMoviePose["root"]>,
      y: NonNullable<IAutoMoviePose["root"]>,
    ): number =>
      compareTotalVector3(x.translation, y.translation) ||
      compareTotalQuaternion(x.rotation, y.rotation),
  );
  if (root !== 0) return root;
  const byName = (
    joints: readonly IAutoMovieJointPose[],
  ): IAutoMovieJointPose[] =>
    [...joints].sort(
      (x: IAutoMovieJointPose, y: IAutoMovieJointPose): number =>
        AutoMovieEngineText.compareCodeUnits(x.bone, y.bone),
    );
  return compareLexicographic(
    byName(a.joints),
    byName(b.joints),
    compareHumanJointPose,
  );
}
