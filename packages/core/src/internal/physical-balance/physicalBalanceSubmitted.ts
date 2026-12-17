import type { IPhysicalBalanceProgramTerms } from "./IPhysicalBalanceProgramTerms";

export function physicalBalanceSubmitted(
  terms: IPhysicalBalanceProgramTerms,
  task: IPhysicalBalanceProgramTerms,
): IPhysicalBalanceProgramTerms {
  return {
    quadratic: terms.quadratic.map((line: number[], i: number): number[] =>
      line.map(
        (value: number, j: number): number => value + task.quadratic[i]![j]!,
      ),
    ),
    linear: terms.linear.map(
      (value: number, i: number): number => value + task.linear[i]!,
    ),
  };
}
