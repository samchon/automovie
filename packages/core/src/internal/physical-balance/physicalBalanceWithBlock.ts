import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { IPhysicalBalanceProgramTerms } from "./IPhysicalBalanceProgramTerms";

export function physicalBalanceWithBlock(
  terms: IPhysicalBalanceProgramTerms,
  row: number,
  column: number,
  block: AutoMovieCorePhysicalBalanceTypes.IIcpControllerQpMatrix,
): IPhysicalBalanceProgramTerms {
  return {
    quadratic: terms.quadratic.map((line: number[], i: number): number[] =>
      i < row || i >= row + 2
        ? line
        : line.map((value: number, j: number): number =>
            j < column || j >= column + 2
              ? value
              : value + block[i - row]![j - column]!,
          ),
    ),
    linear: terms.linear,
  };
}
