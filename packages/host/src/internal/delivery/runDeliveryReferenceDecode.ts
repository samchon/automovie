import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieVideoSoundTrack,
} from "@automovie/interface";

import type { IAutoMovieHostDeliveryReferenceDecode } from "../../delivery/IAutoMovieHostDeliveryReferenceDecode";
import type { IAutoMovieHostDeliveryReferencePlan } from "../../delivery/IAutoMovieHostDeliveryReferencePlan";
import { runFfmpeg } from "../ffmpeg/runFfmpeg";
import { planDeliveryDecode } from "./planDeliveryDecode";
import { readDeliveryDecode } from "./readDeliveryDecode";
import { runDeliverySourceAudioDecode } from "./runDeliverySourceAudioDecode";

/**
 * Measures what the encoder was given, with the same detectors and thresholds
 * as the delivered file: the drawn image sequence and each sound track as the
 * encoder pads and cuts it. The audit attributes a delivered black, frozen or
 * silent interval to the drawn source when this reference shows it too.
 *
 * Both inputs run on the commissioned clock, so the pictures take the film's
 * rate and each sound track its length. Call it while the drawn frames still
 * exist.
 *
 * @param binary The FFmpeg executable already resolved by the delivery host.
 * @param plan The files the delivery encode read.
 * @param expected The commissioned frame count and rational frame rate.
 * @param thresholds The effective detector settings of the delivery audit.
 * @param run The established FFmpeg process owner.
 * @returns Reference evidence of the picture and of each sound track in the
 *   plan's order, decoded or uncovered with its reason.
 */
export async function runDeliveryReferenceDecode(
  binary: string,
  plan: IAutoMovieHostDeliveryReferencePlan,
  expected: Pick<
    IAutoMovieDeliveryContentAudit.IPropsExpected,
    "frameCount" | "frameRate"
  >,
  thresholds: IAutoMovieDeliveryContentAudit.IThresholds,
  run: typeof runFfmpeg = runFfmpeg,
): Promise<IAutoMovieHostDeliveryReferenceDecode> {
  const [numerator, denominator]: IAutoMovieDeliveryContentAudit.Ratio =
    expected.frameRate;
  let video: IAutoMovieDeliveryContentAudit.IStream;
  try {
    const log: string = await run(
      binary,
      planDeliveryDecode(plan.picture, expected.frameRate, thresholds, [
        "-framerate",
        `${numerator}/${denominator}`,
      ]),
    );
    video = (await readDeliveryDecode(log, expected)).video;
  } catch (error) {
    video = {
      success: false,
      type: "uncovered",
      reason: error instanceof Error ? error.message : String(error),
    };
  }
  const audio: IAutoMovieDeliveryContentAudit.IStream[] = await Promise.all(
    plan.audio.map(
      ({
        source,
      }: IAutoMovieVideoSoundTrack): Promise<IAutoMovieDeliveryContentAudit.IStream> =>
        runDeliverySourceAudioDecode(
          binary,
          source,
          (expected.frameCount * denominator) / numerator,
          plan.soundFormat ?? null,
          thresholds.silence,
          run,
        ),
    ),
  );
  return { video, audio };
}
