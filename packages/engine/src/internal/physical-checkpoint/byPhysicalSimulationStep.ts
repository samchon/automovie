import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

export function byPhysicalSimulationStep(
  impulses: IAutoMoviePhysicalSimulationInput.IInput["impulses"],
): IAutoMoviePhysicalSimulationInput.IInput["impulses"][number][][] {
  const steps: IAutoMoviePhysicalSimulationInput.IInput["impulses"][number][][] =
    [];
  for (const impulse of impulses)
    if (Number.isSafeInteger(impulse.step) && impulse.step >= 0)
      (steps[impulse.step] ??= []).push(impulse);
  return steps;
}
