
import type { IHumanArmViolation } from "./IHumanArmViolation";
import { humanArmSwingRadius } from "../kinematics/humanArmSwingRadius";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";

/**
 * The coordinate terms of the reading, in its order: each free coordinate's
 * excess over its hard range, then the chart's swing past its disc. They
 * read the coordinates alone, so a state certified clear by its motion from
 * another reading (`prepareHumanArmMotionDisplacement`) still reads them itself.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Returns: The reader of each term, coordinate units, and what it is, at the
 * arm's coordinates.
 */
export function prepareHumanArmCoordinateExcess(
  c: Pick<
    IHumanArmTrajectoryModelContext,
    "free" | "bounds" | "rest" | "back"
  >,
  a: number,
): (v: readonly number[]) => IHumanArmViolation[] {
  const boxed: readonly IBoxed[] = c.free[a]!.flatMap((d: number): IBoxed[] => {
    const bound: [number, number] | null | undefined = c.bounds[a]![d];
    return bound === null || bound === undefined
      ? []
      : [
          {
            coordinate: d,
            least: bound[0],
            greatest: bound[1],
            what: `coordinate ${d} out of its range`,
          },
        ];
  });
  const radius: number = humanArmSwingRadius(c, a);
  return (v: readonly number[]): IHumanArmViolation[] => [
    ...boxed.map(
      ({ coordinate, least, greatest, what }: IBoxed): IHumanArmViolation => ({
        value: Math.max(least - v[coordinate]!, v[coordinate]! - greatest),
        what,
      }),
    ),
    {
      value: Math.hypot(v[0]!, v[1]!) - radius,
      what: "the swing out of its chart",
    },
  ];
}

/**
 * A free coordinate with a hard range.
 */
interface IBoxed {
  /**
   * The coordinate.
   */
  coordinate: number;

  /**
   * Its least value.
   */
  least: number;

  /**
   * Its greatest value.
   */
  greatest: number;

  /**
   * What its excess is.
   */
  what: string;
}
