import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { runFfmpeg } from "../ffmpeg/runFfmpeg";
import type { DeliveryLoudnessMeter } from "./DeliveryLoudnessMeter";
import type { IDeliveryDecode } from "./IDeliveryDecode";
import { createUnlistedAudio } from "./createUnlistedAudio";
import { planDeliveryDecode } from "./planDeliveryDecode";
import { readDeliveryDecode } from "./readDeliveryDecode";
import { runDeliveryAudioDecode } from "./runDeliveryAudioDecode";

/** Decode the picture and every sound track of a delivery into stream audit evidence. */
export async function decodeDelivery(
  binary: string,
  artifact: string,
  expected: Pick<
    IAutoMovieDeliveryContentAudit.IPropsExpected,
    "frameCount" | "frameRate" | "sounds"
  >,
  thresholds: IAutoMovieDeliveryContentAudit.IThresholds,
  run: typeof runFfmpeg = runFfmpeg,
  meter?: DeliveryLoudnessMeter,
): Promise<IAutoMovieDeliveryContentAudit.IProps["streams"]> {
  try {
    const log: string = await run(
      binary,
      planDeliveryDecode(artifact, expected.frameRate, thresholds),
    );
    const decoded: IDeliveryDecode = await readDeliveryDecode(log, expected);
    const audio: IAutoMovieDeliveryContentAudit.IStream[] =
      decoded.audioIndices.length === 0
        ? decoded.audio
        : await Promise.all(
            decoded.audioIndices.map(
              (
                streamIndex: number,
                order: number,
              ): Promise<IAutoMovieDeliveryContentAudit.IStream> =>
                runDeliveryAudioDecode(
                  binary,
                  artifact,
                  { streamIndex, order },
                  thresholds.silence,
                  run,
                  meter,
                ),
            ),
          );
    return { video: decoded.video, audio };
  } catch (error) {
    const reason: string =
      error instanceof Error ? error.message : String(error);
    return {
      video: { success: false, type: "uncovered", reason },
      audio: createUnlistedAudio(expected),
    };
  }
}
