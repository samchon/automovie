import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import type { IDeliveryDecode } from "./IDeliveryDecode";
import type { IDeliveryVideoLog } from "./IDeliveryVideoLog";
import { createDeliveryVideoLog } from "./createDeliveryVideoLog";

/**
 * Reads native video timing and detector markers from a successful FFmpeg
 * delivery decode. It also identifies the input's first audio stream when one
 * is listed, allowing the host to decide whether the audio pass is required.
 *
 * @param log Complete stderr from a successful video decode.
 * @param expected Commissioned rational frame rate and frame count.
 * @returns Decoded video evidence and the independently observed audio stream
 *   status.
 */
export async function readDeliveryDecode(
  log: string,
  expected: Pick<
    IAutoMovieDeliveryContentAudit.IPropsExpected,
    "frameRate" | "frameCount"
  >,
): Promise<IDeliveryDecode> {
  const reader: IDeliveryVideoLog = createDeliveryVideoLog();
  for (const line of log.split(/\r?\n/u)) reader.push(line);
  return reader.finish(expected);
}
