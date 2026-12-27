import type {
  IAutoMovieSoundLayout,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISoundStage } from "./ISoundStage";
import { STEREO_STAGE } from "./STEREO_STAGE";
import { prepareSpeakerPanner } from "./prepareSpeakerPanner";
import { soundLayoutFault } from "./soundLayoutFault";
import { speakerDirection } from "./speakerDirection";

/**
 * Prepare what a sound sends to each loudspeaker of a layout, or of the stereo
 * pair when none is declared.
 *
 * @throws When the layout has a fault of `soundLayoutFault`.
 */
export function prepareSoundStage(
  layout: IAutoMovieSoundLayout | undefined,
): ISoundStage {
  if (layout === undefined) return STEREO_STAGE;
  const { speakers }: IAutoMovieSoundLayout = layout;
  const fault: string | null = soundLayoutFault(layout);
  if (fault) throw new Error(fault);
  const full: number[] = speakers.flatMap(
    ({ lowFrequencyEffects }, channel): number[] =>
      lowFrequencyEffects ? [] : [channel],
  );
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
      lowFrequencyEffects ? 0 : Math.sqrt(2 / full.length),
    ),
    place: (direction: IAutoMovieVector3, gains: Float64Array): void => {
      const square: number = direction.x * direction.x + direction.y * direction.y + direction.z * direction.z;
      const share: number = Math.min(1, square);
      const toward: readonly number[] | null = square > 0
        ? pan(direction)
        : null;
      gains.fill(0);
      for (const [index, channel] of full.entries()) {
        const gain: number = toward?.[index] ?? 0;
        gains[channel] = Math.sqrt(share * (gain * gain) + (1 - share) / full.length);
      }
    },
  };
}
