import type {
  IAutoMovieProductionAudioProbe,
  IAutoMovieProductionVideoProfile,
} from "@automovie/interface";

import type { IDeliverySoundFormat } from "./IDeliverySoundFormat";
import type { IMp4File } from "./mp4/IMp4File";
import { readMp4DeliveryProbe } from "./mp4/readMp4DeliveryProbe";

/**
 * Read the format that the encoder gave the sound of an MP4 file, the same for
 * every track.
 *
 * @param boxes Gives the boxes of the file, which its other checks share.
 * @returns The format, or null when the file names none that is known. The
 *   profile audit reports such a file.
 */
export async function readDeliverySoundFormat(
  boxes: () => Promise<IMp4File>,
  srgb: Readonly<IAutoMovieProductionVideoProfile["color"]>,
): Promise<IDeliverySoundFormat | null> {
  try {
    const audio: IAutoMovieProductionAudioProbe | undefined =
      readMp4DeliveryProbe(await boxes(), srgb).audio[0];
    return audio === undefined
      ? null
      : { sampleRate: audio.sampleRate, channels: audio.channels };
  } catch {
    return null;
  }
}
