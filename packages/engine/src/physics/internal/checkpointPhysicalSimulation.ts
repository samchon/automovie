import type {
  IAutoMoviePhysicalSimulation,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import { AutoMovieEnginePhysicsCache } from "../AutoMovieEnginePhysicsCache";
import { physicalProfileWithoutHulls } from "./physicalProfileWithoutHulls";

/*
 * An unchanged prefix is established from actual data, never from an edit-time
 * assertion.
 */
export function checkpointPhysicalSimulation(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  previous?: IAutoMoviePhysicalSimulation,
): number {
  if (!previous || previous.cache.protocol !== AutoMovieEnginePhysicsCache.protocol) return 0;
  function strip(value: IAutoMoviePhysicalSimulationInput.IInput): string {
    return JSON.stringify({
      ...value,
      // A longer or shorter film shares its earlier steps: the per-step
      // comparison below finds where the two part.
      duration: 0,
      impulses: [],
      bodies: value.bodies.map(
        (body: (typeof value.bodies)[number]): object => ({
          ...body,
          profile: physicalProfileWithoutHulls(body.profile),
          targets: [],
        }),
      ),
    });
  }
  if (strip(input) !== strip(previous.input)) return 0;
  let first: number = input.duration * input.rate;
  for (let step: number = 0; step <= first; step++) {
    if (
      JSON.stringify(
        input.bodies.map(
          (
            body: (typeof input.bodies)[number],
          ): IAutoMoviePhysicalSimulationInput.ITarget => body.targets[step]!,
        ),
      ) !==
        JSON.stringify(
          previous.input.bodies.map(
            (
              body: (typeof previous.input.bodies)[number],
            ): IAutoMoviePhysicalSimulationInput.ITarget => body.targets[step]!,
          ),
        ) ||
      JSON.stringify(
        input.impulses.filter(
          (impulse: (typeof input.impulses)[number]): boolean =>
            impulse.step === step,
        ),
      ) !==
        JSON.stringify(
          previous.input.impulses.filter(
            (impulse: (typeof previous.input.impulses)[number]): boolean =>
              impulse.step === step,
          ),
        )
    ) {
      first = step;
      break;
    }
  }
  // The last step before the edit a checkpoint was kept at.
  let kept: number = Math.min(first, previous.cache.checkpoints.length) - 1;
  while (kept > 0 && previous.cache.checkpoints[kept] === undefined) kept--;
  return Math.max(0, kept);
}
