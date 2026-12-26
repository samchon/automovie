import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { MEMORY_BUDGET_BYTES } from "../budget/MEMORY_BUDGET_BYTES";
import { runFfmpeg } from "../ffmpeg/runFfmpeg";
import type { DeliveryLoudnessMeter } from "./DeliveryLoudnessMeter";
import type { IDeliveryAudioLog } from "./IDeliveryAudioLog";
import type { IDeliveryAudioScan } from "./IDeliveryAudioScan";
import type { IDeliveryAudioTiming } from "./IDeliveryAudioTiming";
import { createDeliveryAudioLog } from "./createDeliveryAudioLog";
import { createDeliveryAudioScan } from "./createDeliveryAudioScan";

/**
 * Runs one FFmpeg audio decode that writes f32le PCM to stdout and an
 * `ashowinfo` frame log to stderr, and feeds both to the frame log and the
 * silence scan, which also feeds the presented PCM to the loudness meter.
 *
 * @param binary The FFmpeg executable already resolved by the delivery host.
 * @param args Decode arguments whose PCM and frame log describe the same
 *   samples.
 * @param streamIndex The stream index reported with the evidence.
 * @param thresholds The audio silence threshold and minimum duration.
 * @param run The established FFmpeg process owner with separate output
 *   consumers.
 * @param presented The container's presented span, or undefined when every
 *   decoded sample is presented.
 * @param meter Creates the render's loudness meter, when the presented PCM's
 *   loudness and true peak are measured.
 * @param memoryBytes The most PCM kept while the frame log, which arrives on
 *   another pipe, has not yet named the sample format.
 * @returns Audio evidence or a reason decoded content is uncovered.
 */
export async function decodeDeliveryAudio(
  binary: string,
  args: string[],
  streamIndex: number,
  thresholds: IAutoMovieDeliveryContentAudit.IThresholdsSilence,
  run: typeof runFfmpeg,
  presented: IDeliveryAudioTiming | undefined,
  meter?: DeliveryLoudnessMeter,
  memoryBytes: number = MEMORY_BUDGET_BYTES,
): Promise<IAutoMovieDeliveryContentAudit.IStream> {
  const audioLog: IDeliveryAudioLog =
    createDeliveryAudioLog();
  let partialLine: string = "";
  let pendingBytes: number = 0;
  const pending: Buffer[] = [];
  const state: IDecodeDeliveryAudioState = {};

  function consumeLine(line: string): void {
    audioLog.push(line);
    const format: IDeliveryAudioLog.IFormat | undefined = audioLog.format();
    if (state.scan !== undefined || format === undefined) return;
    state.scan = createDeliveryAudioScan(
      format,
      thresholds,
      presented?.duration ?? Number.MAX_SAFE_INTEGER,
      meter,
    );
    for (const chunk of pending) state.scan.push(chunk);
    pending.length = 0;
  }

  try {
    await run(binary, args, undefined, {
      stdout(chunk): void {
        if (state.scan !== undefined) {
          state.scan.push(chunk);
          return;
        }
        pendingBytes += chunk.length;
        if (pendingBytes > memoryBytes)
          throw new Error(
            `FFmpeg wrote ${pendingBytes} bytes of sound without naming its sample format; at most ${memoryBytes} bytes are kept in memory`,
          );
        pending.push(chunk);
      },
      stderr(chunk): void {
        const lines: string[] = (partialLine + chunk).split(/\r?\n/u);
        partialLine = lines.pop() ?? "";
        for (const line of lines) consumeLine(line);
      },
    });
    if (partialLine.length > 0) consumeLine(partialLine);
    if (state.scan === undefined)
      return {
        success: false,
        type: "uncovered",
        reason: "No decoded audio sample format was established",
      };
    return audioLog.finish(streamIndex, state.scan.finish(), presented);
  } catch (error) {
    return {
      success: false,
      type: "uncovered",
      reason: error instanceof Error ? error.message : String(error),
    };
  }
}

interface IDecodeDeliveryAudioState {
  scan?: IDeliveryAudioScan;
}
