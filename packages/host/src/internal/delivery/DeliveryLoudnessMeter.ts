import type {
  IAutoMovieLoudnessMeter,
  IAutoMovieSoundLayout,
} from "@automovie/interface";

/**
 * Creates the meter of a decoded sound from its loudspeakers, or from the number of its
 * channels when every one counts alike, and its rate in hertz.
 */
export type DeliveryLoudnessMeter = (
  channels: number | readonly IAutoMovieSoundLayout.ISpeaker[],
  sampleRate: number,
) => IAutoMovieLoudnessMeter;
