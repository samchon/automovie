import type {
  IAutoMoviePhysicalSimulation,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import { AutoMovieCorePhysicsCache } from "../../physics/dynamics/AutoMovieCorePhysicsCache";
import { physicalProfileWithoutHulls } from "../physical-geometry/physicalProfileWithoutHulls";
import { byPhysicalSimulationStep } from "./byPhysicalSimulationStep";
import { firstChangedDisturbance } from "./firstChangedDisturbance";

/**
 * An unchanged prefix is established from actual data, never from an edit-time
 * assertion.
 */
export function checkpointPhysicalSimulation(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  previous?: IAutoMoviePhysicalSimulation,
): number {
  if (
    previous === undefined ||
    previous.cache.protocol !== AutoMovieCorePhysicsCache.protocol
  )
    return 0;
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
  const impulses = byPhysicalSimulationStep(input.impulses);
  const precedingImpulses = byPhysicalSimulationStep(previous.input.impulses);
  let first: number = Math.min(
    Math.round(input.duration * input.rate),
    firstChangedDisturbance(input, previous.input),
  );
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
      JSON.stringify(impulses[step] ?? []) !==
        JSON.stringify(precedingImpulses[step] ?? [])
    ) {
      first = step;
      break;
    }
  }
  for (
    let kept: number = Math.min(first, previous.cache.checkpoints.length) - 1;
    kept > 0;
    kept--
  ) {
    if (
      previous.cache.checkpoints[kept] !== undefined &&
      previous.cache.controllerCheckpoints[kept] !== undefined &&
      previous.cache.balanceCheckpoints[kept] !== undefined
    )
      return kept;
  }
  return 0;
}
