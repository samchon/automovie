import type { IAutoMoviePhysicalJointEffort } from "@automovie/interface";

export function physicalJointEffort(
  input: IAutoMoviePhysicalJointEffort.IInput,
): number {
  const base: number = input.override ?? input.effort;
  const recovery: number = input.recovery ?? 1;
  const compliant: boolean =
    input.softenedEnd !== undefined && input.time < input.softenedEnd;
  return base * recovery * (compliant ? input.compliance : 1);
}
