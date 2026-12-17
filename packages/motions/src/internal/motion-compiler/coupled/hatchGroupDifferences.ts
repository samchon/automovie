import type { IHumanSequentialConvexRow } from "./IHumanSequentialConvexRow";
import type { IMotionGroupTerm } from "./IMotionGroupTerm";
import type { IMotionGroupLayout } from "./createMotionGroupLayout";

/**
 * State a variable's value, rate or acceleration less a target over a term's
 * steps.
 *
 * The rows are the value, the first and the second difference of
 * `JointPosEqCost`, `JointVelEqCost` and `JointAccEqCost`
 * (tesseract-robotics/trajopt 23335de0, `trajopt/src/trajectory_costs.cpp`),
 * divided by the seconds between steps. A row over fixed steps alone is left
 * out, since the solve cannot change it.
 *
 * @param term The member, what is read and the steps.
 * @param layout The group's variables.
 * @param seconds The seconds between two steps.
 * @returns The reader of one row for each instant, from a variable, its target
 *   and the sign the row takes.
 */
export function hatchGroupDifferences(
  {
    quantity,
    member,
    first,
    last,
  }: IMotionGroupTerm.IBound | IMotionGroupTerm.IPrefer,
  layout: IMotionGroupLayout,
  seconds: number,
): (variable: number, target: number, sign: 1 | -1) => readonly ReadRow[] {
  const stencil: readonly number[] = STENCILS[quantity].map(
    (weight: number): number => weight / seconds ** ORDERS[quantity],
  );
  return (
    variable: number,
    target: number,
    sign: 1 | -1,
  ): readonly ReadRow[] => {
    const rows: ReadRow[] = [];
    for (let step: number = first; step + ORDERS[quantity] <= last; ++step) {
      const index: number[] = [];
      const slope: number[] = [];
      stencil.forEach((weight: number, k: number): void => {
        const at: number | undefined = layout.at(step + k, member, variable);
        if (at === undefined) return;
        index.push(at);
        slope.push(sign * weight);
      });
      if (index.length === 0) continue;
      rows.push(
        (x: readonly number[]): IHumanSequentialConvexRow => ({
          value:
            sign *
            (stencil.reduce(
              (sum: number, weight: number, k: number): number =>
                sum + weight * layout.read(x, step + k, member)[variable]!,
              0,
            ) -
              target),
          index,
          slope,
        }),
      );
    }
    return rows;
  };
}

type Quantity = IMotionGroupTerm.IBound["quantity"];

const ORDERS: Readonly<Record<Quantity, number>> = {
  value: 0,
  rate: 1,
  acceleration: 2,
};

const STENCILS: Readonly<Record<Quantity, readonly number[]>> = {
  value: [1],
  rate: [-1, 1],
  acceleration: [1, -2, 1],
};

type ReadRow = (x: readonly number[]) => IHumanSequentialConvexRow;
