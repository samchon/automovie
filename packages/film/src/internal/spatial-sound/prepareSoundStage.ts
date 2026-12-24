import type {
  IAutoMovieSoundLayout,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISoundStage } from "./ISoundStage";
import { STEREO_STAGE } from "./STEREO_STAGE";
import { prepareSpeakerPanner } from "./prepareSpeakerPanner";
import { speakerDirection } from "./speakerDirection";

/**
 * Prepare what a sound sends to each loudspeaker of a layout, or of the stereo
 * pair when none is declared.
 */
export function prepareSoundStage(
  layout: IAutoMovieSoundLayout | undefined,
): ISoundStage {
  if (layout === undefined) return STEREO_STAGE;
  const { speakers }: IAutoMovieSoundLayout = layout;
  const labels: ReadonlySet<string> = new Set(
    speakers.map(({ label }): string => label),
  );
  if (labels.size !== speakers.length)
    throw new Error("Every loudspeaker of a sound layout needs its own label.");
  const full: number[] = speakers.flatMap(
    ({ lowFrequencyEffects }, channel): number[] =>
      lowFrequencyEffects ? [] : [channel],
  );
  if (full.length === 0)
    throw new Error("A sound layout needs a loudspeaker that takes the whole range of frequencies.");
  const pan: (direction: IAutoMovieVector3) => readonly number[] =
    prepareSpeakerPanner(
      full.map((channel): IAutoMovieVector3 =>
        speakerDirection(speakers[channel]!),
      ),
    );
  return {
    channels: speakers.length,
    speakers,
    everywhere: speakers.map(({ lowFrequencyEffects }): number =>
      lowFrequencyEffects ? 0 : Math.sqrt(2 / full.length)),
    place: (direction: IAutoMovieVector3, gains: Float64Array): void => {
      const square: number = direction.x ** 2 + direction.y ** 2 + direction.z ** 2;
      const share: number = Math.min(1, square);
      const toward: readonly number[] | null = square > 0 ? pan(direction) : null;
      gains.fill(0);
      for (const [index, channel] of full.entries())
        gains[channel] = Math.sqrt(share * (toward?.[index] ?? 0) ** 2 + (1 - share) / full.length);
    },
  };
}
