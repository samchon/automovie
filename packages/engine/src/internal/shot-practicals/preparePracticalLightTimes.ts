import type { IAutoMovieCompilePracticalLightMotion } from "@automovie/interface";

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
  const { duration, light, on }: typeof input = input;
  if (duration <= 0)
    throw new Error("practical light duration must be positive");
  if (light.intensity < 0)
    throw new Error("practical light intensity must be nonnegative");
  if (
    on !== undefined &&
    (0 > on.start || on.start >= on.end || on.end > duration)
  )
    throw new Error(
      "practical light interval must satisfy 0 <= start < end <= duration",
    );
  if (moving && !input.sampleTimes?.length)
    throw new Error(
      "practical light sample times are required for a moving prop",
    );

  const times: number[] = [
    ...new Set([
      0,
      duration,
      ...(input.sampleTimes ?? []),
      ...(on === undefined ? [] : [on.start, on.end]),
    ]),
  ];
  if (times.some((time: number): boolean => 0 > time || time > duration))
    throw new Error("practical light sample times must lie in [0, duration]");
  return times.sort((a: number, b: number): number => a - b);
}
