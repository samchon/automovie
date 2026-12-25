import type {
  IAutoMovieProductionAudioProbe,
  IAutoMovieProductionVideoProfile,
} from "@automovie/interface";

import type { IDeliverySoundFormat } from "./IDeliverySoundFormat";
import { readMp4DeliveryProbe } from "./mp4/readMp4DeliveryProbe";
import { readMp4File } from "./mp4/readMp4File";

/**
 * Read the format that the encoder gave the sound of an MP4 file, the same for
 * every track.
 *
 * @returns The format, or null when the file names none that is known. The
 *   profile audit reports such a file.
 */
export async function readDeliverySoundFormat(
  path: string,
  srgb: Readonly<IAutoMovieProductionVideoProfile["color"]>,
): Promise<IDeliverySoundFormat | null> {
  try {
    const audio: IAutoMovieProductionAudioProbe | undefined =
      readMp4DeliveryProbe(await readMp4File(path), srgb).audio[0];
    return audio === undefined
      ? null
      : { sampleRate: audio.sampleRate, channels: audio.channels };
  } catch {
    return null;
  }
}
