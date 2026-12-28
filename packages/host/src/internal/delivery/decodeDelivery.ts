import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import type { ILineReader } from "../ffmpeg/ILineReader";
import { createLineReader } from "../ffmpeg/createLineReader";
import { runFfmpeg } from "../ffmpeg/runFfmpeg";
import type { DeliveryLoudnessMeter } from "./DeliveryLoudnessMeter";
import type { IDeliveryDecode } from "./IDeliveryDecode";
import type { IDeliveryVideoLog } from "./IDeliveryVideoLog";
import { PendingAudioBudget } from "./PendingAudioBudget";
import { createDeliveryVideoLog } from "./createDeliveryVideoLog";
import { createUnlistedAudio } from "./createUnlistedAudio";
import type { IMp4File } from "./mp4/IMp4File";
import { planDeliveryDecode } from "./planDeliveryDecode";
import { prepareDeliveryAudioTracks } from "./prepareDeliveryAudioTracks";
import { runDeliveryAudioDecode } from "./runDeliveryAudioDecode";

/**
 * Decode the picture and every sound track of a delivery into stream audit evidence.
 * Each log is read line by line as it arrives, however long the film is.
 *
 * @param heard Takes the listing of all streams that opens the log of the picture's decode.
 * @param boxes Gives the boxes of the file, which its other checks share.
 */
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
  heard?: (log: string) => void,
  boxes?: () => Promise<IMp4File>,
): Promise<IAutoMovieDeliveryContentAudit.IProps["streams"]> {
  try {
    const log: IDeliveryVideoLog = createDeliveryVideoLog();
    const lines: ILineReader = createLineReader(log.push);
    await run(
      binary,
      planDeliveryDecode(artifact, expected.frameRate, thresholds),
      undefined,
      { stderr: lines.push },
    );
    lines.finish();
    heard?.(log.listing());
    const decoded: IDeliveryDecode = await log.finish(expected);
    if (decoded.audioIndices.length === 0)
      return { video: decoded.video, audio: decoded.audio };

    // Finish shared I/O before starting the parallel decodes in listing order.
    const readTrack: Awaited<ReturnType<typeof prepareDeliveryAudioTracks>> =
      await prepareDeliveryAudioTracks(artifact, boxes);
    const pending = new PendingAudioBudget();
    const audio: IAutoMovieDeliveryContentAudit.IStream[] = await Promise.all(
      decoded.audioIndices.map(
        (
          streamIndex: number,
          order: number,
        ): Promise<IAutoMovieDeliveryContentAudit.IStream> =>
          runDeliveryAudioDecode(
            binary,
            artifact,
            { streamIndex, order, track: readTrack(streamIndex) },
            thresholds.silence,
            run,
            meter,
            pending,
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
