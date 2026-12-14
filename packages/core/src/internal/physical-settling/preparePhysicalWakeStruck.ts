import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import { length as lengthVector3 } from "../vectors/vector3/length";

/**
 * Whether an authored nonzero impulse strikes the body, by output step.
 */
export function preparePhysicalWakeStruck(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  body: IAutoMoviePhysicalSimulationInput.IBody,
): boolean[] {
  const steps: number[] = input.impulses
    .filter(
      (impulse: (typeof input.impulses)[number]): boolean =>
        impulse.body === body.id &&
        lengthVector3(impulse.impulse) > 0,
    )
    .map((impulse: (typeof input.impulses)[number]): number => impulse.step);
  return body.targets.map(
    (_: IAutoMoviePhysicalSimulationInput.ITarget, step: number): boolean =>
      steps.includes(step),
  );
}
