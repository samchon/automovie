import type { IAutoMovieSoundLayout } from "@automovie/interface";

/** Why nothing can be mixed for the loudspeakers of a layout, or null when it can. */
export function soundLayoutFault(
  { speakers }: IAutoMovieSoundLayout,
): string | null {
  if (
    new Set(speakers.map(({ label }): string => label)).size !==
    speakers.length
  )
    return "Every loudspeaker of a sound layout needs its own label.";
  return speakers.every(
    ({ lowFrequencyEffects }): boolean => !!lowFrequencyEffects,
  )
    ? "A sound layout needs a loudspeaker that takes the whole range of frequencies."
    : null;
}
