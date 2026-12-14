import type { IAutoMovieCompilePracticalLightMotion } from "@automovie/interface";

import { preparePracticalLightTimesOutcome } from "./preparePracticalLightTimesOutcome";

/**
 * Admit a practical light's binding and order the seconds its emitter is baked
 * at: zero, the duration, the requested sample times and the `on` bounds,
 * each once, ascending.
 *
 * @param input The binding without its prop and object clips.
 * @param moving Whether any object clip moves the prop.
 * @returns The ascending unique bake seconds.
 * @throws {Error} When the duration is not positive, the intensity is
 *   negative, `on` leaves `[0, duration]` or is empty, a moving prop has no
 *   sample times, or a second leaves `[0, duration]`, checked in that order.
 */
export function preparePracticalLightTimes(
  input: Omit<IAutoMovieCompilePracticalLightMotion, "prop" | "objectMotions">,
  moving: boolean,
): number[] {
  const prepared = preparePracticalLightTimesOutcome(input, moving);
  if (!prepared.success) throw new Error(prepared.errors[0]!.reason);
  return prepared.value;
}
