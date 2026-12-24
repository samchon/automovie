import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieFilmFrameClock,
} from "@automovie/interface";

import type { IDeliveryDecode } from "./IDeliveryDecode";
import type { IDeliveryVideoLog } from "./IDeliveryVideoLog";
import { createDeliveryVideoLog } from "./createDeliveryVideoLog";

/**
 * Reads native video timing and detector markers from a successful FFmpeg
 * delivery decode. It also identifies the audio streams the input lists, so
 * that the host can decode each.
 *
 * @param log Complete stderr from a successful video decode.
 * @param expected Commissioned rational frame rate, frame count and sound tracks.
 * @param clock Optional shared film frame clock from an owning compiler session.
 * @returns Decoded video evidence and the independently observed audio
 *   streams.
 */
export async function readDeliveryDecode(
  log: string,
  expected: Pick<
    IAutoMovieDeliveryContentAudit.IPropsExpected,
    "frameRate" | "frameCount" | "sounds"
  >,
  clock?: IAutoMovieFilmFrameClock,
): Promise<IDeliveryDecode> {
  const reader: IDeliveryVideoLog = createDeliveryVideoLog(clock);
  for (const line of log.split(/\r?\n/u)) reader.push(line);
  return reader.finish(expected);
}
