import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IDeliveryVideoDetector } from "./IDeliveryVideoDetector";
import type { IDeliveryVideoLog } from "./IDeliveryVideoLog";
import { createDeliveryVideoLog } from "./createDeliveryVideoLog";
import { planDeliveryVideoAudit } from "./planDeliveryVideoAudit";

describe("createDeliveryVideoLog", () => {
  test("reads and plans a detector that only its record describes", async () => {
    const detector: IDeliveryVideoDetector = {
      name: "black",
      filter: (_thresholds, frameSeconds: number): string =>
        `flash=period=${frameSeconds}`,
      start: "lavfi.flash.on",
      end: "lavfi.flash.off",
      startCarrier: "earlier",
      minimumFrames: 2,
      opaqueOnly: false,
    };
    const moment = { ticks: 1, timeBase: [1, 1] as [number, number] };
    const plan: string[] = planDeliveryVideoAudit(
      [4, 1],
      {
        black: {
          minimumDuration: moment,
          minimumPictureRatio: 1,
          maximumPixelThreshold: 0,
        },
        frozen: { minimumDuration: moment, maximumMeanDifference: 0 },
        silence: { minimumDuration: moment, maximumAmplitude: 0 },
      },
      [],
      [detector],
    );
    assert.equal(
      plan[plan.indexOf("-vf") + 1],
      "showinfo=checksum=0,flash=period=0.25,metadata=mode=print",
    );

    const log: IDeliveryVideoLog = createDeliveryVideoLog(undefined, [detector]);
    /** The metadata a frame carries, by its tick. */
    const metadata: Readonly<Record<number, readonly string[]>> = {
      // The start at frame 1 is told on frame 2; other filters' keys are skipped.
      2: ["lavfi.black_start=0.5", "lavfi.flash.on=0.25"],
      3: ["lavfi.flash.off=0.75"],
      // One frame is too short for this detector.
      4: ["lavfi.flash.on=1"],
      5: ["lavfi.flash.off=1.25"],
    };
    log.push("Input #0, mov, from 'film.mp4':");
    log.push("  Stream #0:0[0x1](und): Video: h264");
    log.push("Stream mapping:");
    log.push("[Parsed_showinfo_0 @ a] config in time_base: 1/4, frame_rate: 4/1");
    for (let tick: number = 0; tick < 6; ++tick) {
      log.push(
        `[Parsed_showinfo_0 @ a] n: ${tick} pts: ${tick} pts_time:${tick / 4} duration: 1 duration_time:0.25`,
      );
      const entries: readonly string[] = metadata[tick] ?? [];
      if (entries.length === 0) continue;
      log.push(
        `[Parsed_metadata_2 @ b] frame:${tick} pts:${tick} pts_time:${tick / 4}`,
      );
      for (const entry of entries)
        log.push(`[Parsed_metadata_2 @ b] ${entry}`);
    }
    const { video } = await log.finish({ frameRate: [4, 1], frameCount: 6 });
    assert.ok(video.success);
    assert.deepEqual(video.observations, [
      {
        detector: "black",
        start: { ticks: 1, timeBase: [1, 4] },
        end: { ticks: 3, timeBase: [1, 4] },
      },
    ]);
  });
});
