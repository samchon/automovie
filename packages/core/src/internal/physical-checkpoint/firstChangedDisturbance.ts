import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import { byDisturbedBody } from "./byDisturbedBody";

/** A body's first push may have already planned for any later authored push. */
export function firstChangedDisturbance(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  previous: IAutoMoviePhysicalSimulationInput.IInput,
): number {
  const current: Map<string, IAutoMoviePhysicalSimulationInput.IInputImpulse[]> =
    byDisturbedBody(input);
  const earlier: Map<string, IAutoMoviePhysicalSimulationInput.IInputImpulse[]> =
    byDisturbedBody(previous);
  const substeps: number = input.substeps ?? 16;
  let first: number = Infinity;
  for (const id of new Set([...current.keys(), ...earlier.keys()])) {
    const next: readonly IAutoMoviePhysicalSimulationInput.IInputImpulse[] =
      current.get(id) ?? [];
    const old: readonly IAutoMoviePhysicalSimulationInput.IInputImpulse[] =
      earlier.get(id) ?? [];
    if (
      next.length === old.length &&
      next.every(({ step, impulse }, index: number): boolean => {
        const other: IAutoMoviePhysicalSimulationInput.IInputImpulse =
          old[index]!;
        return (
          step === other.step &&
          Object.is(impulse.x, other.impulse.x) &&
          Object.is(impulse.y, other.impulse.y) &&
          Object.is(impulse.z, other.impulse.z)
        );
      })
    )
      continue;
    for (const pushes of [next, old])
      for (const push of pushes) {
        // Match the tracker, which first reads a push on the second substep.
        const tick: number = (push.step - 1) * substeps + 2;
        if (Number.isInteger(tick) && tick > 0)
          first = Math.min(first, Math.ceil(tick / substeps));
      }
  }
  return first;
}
