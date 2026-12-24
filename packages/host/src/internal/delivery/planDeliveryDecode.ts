import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { planDeliveryInput } from "./planDeliveryInput";
import { planDeliveryVideoAudit } from "./planDeliveryVideoAudit";

/**
 * Plans a read-only FFmpeg pass over the primary decoded video stream.
 *
 * The same plan measures the encoder's own image-sequence input when given the
 * input options the encoder used, such as its `-framerate`.
 *
 * @param path The delivery file, or the encoder's input pattern, to decode.
 * @param frameRate The commissioned rational delivery frame rate.
 * @param thresholds The delivery audit's detector settings.
 * @param inputOptions Demuxer options placed before the input, empty for a
 *   delivery file.
 * @returns Arguments for a shell-free invocation with evidence on stderr.
 */
export function planDeliveryDecode(
  path: string,
  frameRate: IAutoMovieDeliveryContentAudit.Ratio,
  thresholds: IAutoMovieDeliveryContentAudit.IThresholds,
  inputOptions: readonly string[] = [],
): string[] {
  return [
    ...planDeliveryInput(path, inputOptions),
    ...planDeliveryVideoAudit(frameRate, thresholds),
  ];
}
