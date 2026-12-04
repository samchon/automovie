import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieLoudnessMeter,
  IAutoMovieProductionVideoProfile,
} from "@automovie/interface";

import { readMp4DeliveryProbe, type IReadDeliveryProbeResult } from "../internal/delivery/mp4/readMp4DeliveryProbe";
import { readMp4File } from "../internal/delivery/mp4/readMp4File";
import { planDeliveryDecode } from "../internal/delivery/planDeliveryDecode";
import { readDeliveryDecode } from "../internal/delivery/readDeliveryDecode";
import { runDeliveryAudioDecode } from "../internal/delivery/runDeliveryAudioDecode";
import { runDeliveryReferenceDecode } from "../internal/delivery/runDeliveryReferenceDecode";
import { runFfmpeg } from "../internal/ffmpeg/runFfmpeg";
import type { IAutoMovieCliDeliveryReferenceDecode } from "./IAutoMovieCliDeliveryReferenceDecode";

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
    run: typeof runFfmpeg = runFfmpeg,
    meter?: (channels: 1 | 2) => IAutoMovieLoudnessMeter,
  ): Promise<IAutoMovieDeliveryContentAudit.IProps["streams"]> {
    try {
      const log = await run(
        binary,
        planDeliveryDecode(artifact, expected.frameRate, thresholds),
      );
      const decoded = await readDeliveryDecode(log, expected);
      const audio =
        decoded.audioIndex === undefined
          ? decoded.audio
          : await runDeliveryAudioDecode(
              binary,
              artifact,
              decoded.audioIndex,
              thresholds.silence,
              run,
              meter,
            );
      return { video: decoded.video, audio };
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      return {
        video: { success: false, type: "uncovered", reason },
        audio: {
          success: false,
          type: "uncovered",
          reason: "The delivery input stream listing was incomplete",
        },
      };
    }
  }

  /** Decodes the picture and soundtrack inputs used to encode a delivery. */
  export function referenceDecode(
    binary: string,
    encoder: readonly string[],
    expected: Expected,
    thresholds: Thresholds,
    run: typeof runFfmpeg = runFfmpeg,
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
type Expected = Pick<
  IAutoMovieDeliveryContentAudit.IProps["expected"],
  "frameCount" | "frameRate"
>;
type Thresholds = IAutoMovieDeliveryContentAudit.IProps["thresholds"];
