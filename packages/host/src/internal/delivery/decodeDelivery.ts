import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { runFfmpeg } from "../ffmpeg/runFfmpeg";
import type { DeliveryLoudnessMeter } from "./DeliveryLoudnessMeter";
import type { IDeliveryDecode } from "./IDeliveryDecode";
import { planDeliveryDecode } from "./planDeliveryDecode";
import { readDeliveryDecode } from "./readDeliveryDecode";
import { runDeliveryAudioDecode } from "./runDeliveryAudioDecode";

/** Decode delivery picture and audio into stream audit evidence. */
export async function decodeDelivery(
  binary: string,
  artifact: string,
  expected: Pick<
    IAutoMovieDeliveryContentAudit.IPropsExpected,
    "frameCount" | "frameRate"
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
    const audio: IAutoMovieDeliveryContentAudit.IStream =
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
    const reason: string =
      error instanceof Error ? error.message : String(error);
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
