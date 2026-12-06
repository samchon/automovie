import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import type { IXpbdLoopMotorRow } from "./IXpbdLoopMotorRow";
import { prepareXpbdJointMotorCap } from "./prepareXpbdJointMotorCap";

/**
 * Prepare the holds of a solution: each free motor whose impulse exceeds its
 * cap on that impulse's direction is held at the cap, the held ones stay.
 */
export function prepareXpbdLoopMotorClamp(
  h: number,
): (
  rows: readonly IXpbdLoopMotorRow[],
  held: readonly (number | null)[],
  solution: readonly number[],
) => (number | null)[] {
  const capOf: ReturnType<typeof AutoMovieEngineXpbdJoint.prepareCap> =
    prepareXpbdJointMotorCap(h);
  return (
    rows: readonly IXpbdLoopMotorRow[],
    held: readonly (number | null)[],
    solution: readonly number[],
  ): (number | null)[] =>
    rows.map((row: IXpbdLoopMotorRow, index: number): number | null => {
      const mu: number = solution[3 + index]!;
      const cap: number = capOf(row.motor, mu);
      const fixed: number | null = held[index]!;
      return fixed === null && Math.abs(mu) > cap
        ? Math.sign(mu) * cap
        : fixed;
    });
}
