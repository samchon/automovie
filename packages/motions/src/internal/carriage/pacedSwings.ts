import type { ICarriage } from "./ICarriage";
import type { IPacedSwing } from "./IPacedSwing";
import { pacedCount } from "./pacedCount";

/**
 * Swings that go on for a number of seconds, those with a rate counted out for it.
 *
 * @param swings The swings.
 * @param seconds How long they go on.
 * @returns The same swings, each with its count.
 */
export function pacedSwings(
  swings: readonly IPacedSwing[],
  seconds: number,
): readonly ICarriage.ISwing[] {
  return swings.map(({ angles, repeat }) => {
    if (!("perMinute" in repeat)) return { angles, repeat };
    const { perMinute, ...way } = repeat;
    return { angles, repeat: { ...way, count: pacedCount(perMinute, seconds) } };
  });
}
