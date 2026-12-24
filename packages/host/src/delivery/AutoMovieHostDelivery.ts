import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieProductionVideoProfile,
} from "@automovie/interface";

import type { AutoMovieHostFfmpeg } from "../ffmpeg/AutoMovieHostFfmpeg";
import type { DeliveryLoudnessMeter } from "../internal/delivery/DeliveryLoudnessMeter";
import { decodeDelivery } from "../internal/delivery/decodeDelivery";
import { readMp4DeliveryProbe } from "../internal/delivery/mp4/readMp4DeliveryProbe";
import { readMp4File } from "../internal/delivery/mp4/readMp4File";
import { runDeliveryReferenceDecode } from "../internal/delivery/runDeliveryReferenceDecode";
import type { IAutoMovieHostDeliveryProbe } from "./IAutoMovieHostDeliveryProbe";
import type { IAutoMovieHostDeliveryReferenceDecode } from "./IAutoMovieHostDeliveryReferenceDecode";
import type { IAutoMovieHostDeliveryReferencePlan } from "./IAutoMovieHostDeliveryReferencePlan";

/** Read delivery files and decode media with FFmpeg. */
export namespace AutoMovieHostDelivery {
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
    expected: Pick<
      IAutoMovieDeliveryContentAudit.IPropsExpected,
      "frameCount" | "frameRate"
    >,
    thresholds: IAutoMovieDeliveryContentAudit.IThresholds,
    run: AutoMovieHostFfmpeg.IRun | undefined = undefined,
    meter?: DeliveryLoudnessMeter,
  ): Promise<IAutoMovieDeliveryContentAudit.IProps["streams"]> {
    return decodeDelivery(binary, artifact, expected, thresholds, run, meter);
  }

  /** Decodes the picture and soundtrack inputs used to encode a delivery. */
  export function referenceDecode(
    binary: string,
    plan: IAutoMovieHostDeliveryReferencePlan,
    expected: Pick<
      IAutoMovieDeliveryContentAudit.IPropsExpected,
      "frameCount" | "frameRate"
    >,
    thresholds: IAutoMovieDeliveryContentAudit.IThresholds,
    run: AutoMovieHostFfmpeg.IRun | undefined = undefined,
  ): Promise<IAutoMovieHostDeliveryReferenceDecode> {
    return runDeliveryReferenceDecode(
      binary,
      plan,
      expected,
      thresholds,
      run,
    );
  }
}
