import type { IAutoMovieRigJoint } from "@automovie/interface";

import type { IRigFinding } from "./IRigFinding";
import { rigFinding } from "./rigFinding";

/**
 * Name the balls whose border was not stated between the ranges of their two swings.
 *
 * Without a stated border the ball takes a quarter of an ellipse between the range of one
 * swing and that of the other, which is a guess wherever a swing has an end.
 */
export function assumedBorders(
  joints: readonly IAutoMovieRigJoint[],
): readonly IRigFinding[] {
  const assumed: readonly string[] = joints
    .filter(({ motion }) =>
      motion.type === "ball" && motion.border === undefined &&
      (motion.x.range !== null || motion.y.range !== null))
    .map(({ id }) => id);
  return assumed.length === 0 ? [] : [rigFinding({
    kind: "unsupported",
    severity: "warning",
    segments: [],
    value: assumed.join(", "),
    expected: "How far these joints swing to every side",
    reason: "Each swing of these joints has a range of its own. Between two of them the rig assumes a quarter of an ellipse.",
    fix: "Nothing, where no motion swings a joint far to two sides at once. Measure the border where one does.",
  })];
}
