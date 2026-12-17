import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import type { IHumanAngleRange } from "./solver/IHumanAngleRange";

/**
 * Each coordinate's hard bounds, every QP's box constraints as in TrajOpt: the
 * twist interval and the elbow's and wrist's ranges of the skeleton, not
 * widened, so no iterate leaves the range forward kinematics clamps to; the
 * rest and the back arm enter clamped (`prepareEncodeHumanArm`). The
 * shoulder's twist stays widened to the rest and the back arm's chart reading,
 * which a clamped clinical triple meets only to its rounding. None for the
 * chart's two, which the chart's disc bounds.
 */
export function prepareHumanArmCoordinateBoxes(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
): (
  rest: readonly number[],
  back: readonly number[],
) => ([number, number] | null)[] {
  const { upper, lower, hand }: IAutoMovieMotionHumanArmGeometry.ISetup["constraint"] =
    setup.constraint;
  const twist: IHumanAngleRange = upper.swingTwist!.twist;
  const distal: readonly ([number, number] | null)[] = [
    lower?.flexion,
    lower?.abduction,
    lower?.twist,
    hand?.flexion,
    hand?.abduction,
    hand?.twist,
  ].map(
    (range: IHumanAngleRange | null | undefined): [number, number] | null =>
      range === null || range === undefined ? null : [range.min, range.max],
  );
  return (
    rest: readonly number[],
    back: readonly number[],
  ): ([number, number] | null)[] => [
    null,
    null,
    [
      Math.min(twist.min, rest[2]!, back[2]!),
      Math.max(twist.max, rest[2]!, back[2]!),
    ],
    ...distal,
  ];
}
