import type { IAutoMovieProductionVideoProfile, IAutoMovieLoudnessMeter, IAutoMovieDeliveryContentAudit } from "@automovie/interface";
import type { IReadDeliveryProbeResult } from "../internal/delivery/mp4/IReadDeliveryProbeResult";
import { readMp4DeliveryProbe } from "../internal/delivery/mp4/readMp4DeliveryProbe";
import { readMp4File } from "../internal/delivery/mp4/readMp4File";
import { runDeliveryReferenceDecode } from "../internal/delivery/runDeliveryReferenceDecode";
import type { runFfmpeg } from "../internal/ffmpeg/runFfmpeg";
import type { IAutoMovieCliDeliveryReferenceDecode } from "./IAutoMovieCliDeliveryReferenceDecode";
import type { Expected } from "../internal/delivery/Expected";
import type { Thresholds } from "../internal/delivery/Thresholds";
import { decodeDelivery } from "../internal/delivery/decodeDelivery";

/** Node CLI delivery file probes and FFmpeg decode evidence. */
export namespace AutoMovieCliDelivery {
  /** Reads MP4 track and timing facts from the file headers. */
  export async function readProbe(
    path: string,
    srgb: Readonly<IAutoMovieProductionVideoProfile["color"]>,
  ): Promise<IReadDeliveryProbeResult> {
    return readMp4DeliveryProbe(await readMp4File(path), srgb);
  }

  /**
   * Decodes an encoded delivery for native stream audit evidence. The primary
   * video decode also inventories the source; audio is decoded only when the
   * source lists a primary audio stream. Any failure reports both streams as
   * uncovered with its reason.
   */
  export async function decode(
    binary: string,
    artifact: string,
    expected: Expected,
    thresholds: Thresholds,
    run: typeof runFfmpeg | undefined = undefined,
    meter?: (channels: 1 | 2) => IAutoMovieLoudnessMeter,
  ): Promise<IAutoMovieDeliveryContentAudit.IProps["streams"]> {
    return decodeDelivery(binary, artifact, expected, thresholds, run, meter);
  }

  /** Decodes the picture and soundtrack inputs used to encode a delivery. */
  export function referenceDecode(
    binary: string,
    encoder: readonly string[],
    expected: Expected,
    thresholds: Thresholds,
    run: typeof runFfmpeg | undefined = undefined,
  ): Promise<IAutoMovieCliDeliveryReferenceDecode> {
    return runDeliveryReferenceDecode(
      binary,
      encoder,
      expected,
      thresholds,
      run,
    );
  }
}
