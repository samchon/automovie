import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import type { IBoneTree } from "../part-templates/IBoneTree";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import type { IQuadrupedJointRanges } from "../quadruped-anatomy/IQuadrupedJointRanges";
import type { IQuadrupedFigure } from "./IQuadrupedFigure";
import { barTowards } from "./barTowards";

/**
 * The axes of one bone, each a hinge of its own: the bone's name for its flexion about the
 * animal's left, `Abduction` square to that and to the bone, and `Twist` about the bone.
 *
 * Both sides of a pair take the same values in a mirrored pose, since the last two axes of the
 * right one point the other way. An axis that its range locks at rest is left out.
 *
 * @param bone The bone's name.
 * @param right Whether it lies on the right.
 * @param ranges What it may turn, stated for the left side.
 * @param lean Degrees of the bone at rest from straight up toward the front.
 * @param above The same of the bone that carries it.
 */
export function declareQuadrupedAxes(
  directions: IQuadrupedFigure.IBars,
  bone: string,
  right: boolean,
  { flexion, abduction, twist }: IQuadrupedJointRanges,
  lean: IStandingBodies.Measure,
  above: IStandingBodies.Measure,
): Readonly<Record<string, Omit<IBoneTree.IAxis, "range"> & {
  readonly range: readonly [IStandingBodies.Measure, IStandingBodies.Measure];
}>> {
  // A range counted from another direction starts where the bone stands from that direction.
  const rest: IStandingBodies.Measure = !("from" in flexion)
    ? 0
    : MEASURE.less(
        lean,
        flexion.from === "above"
          ? above
          : barTowards(directions, `${bone}Reference`, flexion.from.y, flexion.from.z).lean,
      );
  // A reversed interval must still reach the joint checks. Only [0, 0] is fixed.
  const free = ({ least, most }: IQuadrupedJointRanges["twist"]): IAutoMovieModelDeclaration.IExpression<never> => ({
    operator: ">",
    left: { operator: "max", left: 0, right: { operator: "max", left: least, right: most } },
    right: { operator: "min", left: 0, right: { operator: "min", left: least, right: most } },
  });
  return {
    [bone]: {
      turn: PART_FRAMES.Y_TO_POS_X_ROLL,
      range: [MEASURE.less(flexion.least, rest), MEASURE.less(flexion.most, rest)],
    },
    [`${bone}Abduction`]: {
      enabled: free(abduction),
      turn: right ? PART_FRAMES.Y_TO_NEG_Z : PART_FRAMES.Y_TO_POS_Z,
      range: [abduction.least, abduction.most],
    },
    [`${bone}Twist`]: {
      enabled: free(twist),
      turn: right ? PART_FRAMES.Y_TO_NEG_Y : PART_FRAMES.IDENTITY,
      range: [twist.least, twist.most],
    },
  };
}
