import type { AutoMovieHostFfmpeg } from "../ffmpeg/AutoMovieHostFfmpeg";
import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieLoudnessMeter,
  IAutoMovieProductionVideoProfile,
} from "@automovie/interface";

import { decodeDelivery } from "../internal/delivery/decodeDelivery";
import { readMp4DeliveryProbe } from "../internal/delivery/mp4/readMp4DeliveryProbe";
import { readMp4File } from "../internal/delivery/mp4/readMp4File";
import { runDeliveryReferenceDecode } from "../internal/delivery/runDeliveryReferenceDecode";
import type { IAutoMovieHostDeliveryProbe } from "./IAutoMovieHostDeliveryProbe";
import type { IAutoMovieHostDeliveryReferenceDecode } from "./IAutoMovieHostDeliveryReferenceDecode";

/** Read delivery files and decode media with FFmpeg. */
export namespace AutoMovieHostDelivery {
  /** Expected picture count and cadence. */
  export type IExpected = Pick<
    IAutoMovieDeliveryContentAudit.IProps["expected"],
    "frameCount" | "frameRate"
  >;

  /** Picture and audio limits supplied by the delivery profile. */
  export type IThresholds = IAutoMovieDeliveryContentAudit.IProps["thresholds"];

  /** Reads MP4 track and timing facts from the file headers. */
  export async function readProbe(
    path: string,
    srgb: Readonly<IAutoMovieProductionVideoProfile["color"]>,
  ): Promise<IAutoMovieHostDeliveryProbe> {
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
    expected: IExpected,
    thresholds: IThresholds,
    run: AutoMovieHostFfmpeg.IRun | undefined = undefined,
    meter?: (channels: 1 | 2) => IAutoMovieLoudnessMeter,
  ): Promise<IAutoMovieDeliveryContentAudit.IProps["streams"]> {
    return decodeDelivery(binary, artifact, expected, thresholds, run, meter);
  }

  /** Decodes the picture and soundtrack inputs used to encode a delivery. */
  export function referenceDecode(
    binary: string,
    encoder: readonly string[],
    expected: IExpected,
    thresholds: IThresholds,
    run: AutoMovieHostFfmpeg.IRun | undefined = undefined,
  ): Promise<IAutoMovieHostDeliveryReferenceDecode> {
    return runDeliveryReferenceDecode(
      binary,
      encoder,
      expected,
      thresholds,
      run,
    );
  }
}
