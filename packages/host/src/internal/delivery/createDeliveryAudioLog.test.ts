import type { IDeliveryAudioScan } from "./IDeliveryAudioScan";
import type { IDeliveryAudioLog } from "./IDeliveryAudioLog";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createDeliveryAudioLog } from "./createDeliveryAudioLog";

type PcmEvidence = IDeliveryAudioScan.IMeasurement;

const PCM: PcmEvidence = {
  sampleFrames: 8,
  valid: true,
  silent: [{ start: 3, end: null }],
};

const FIRST: string =
  "[Parsed_ashowinfo_0 @ 0x1] n:0 pts:-2 pts_time:-0.25 fmt:flt " +
  "channels:2 chlayout:stereo rate:8 nb_samples:4 checksum:00000000";

const SECOND: string =
  "[Parsed_ashowinfo_0 @ 0x1] n:1 pts:2 pts_time:0.25 fmt:flt " +
  "channels:2 chlayout:stereo rate:8 nb_samples:4 checksum:00000000";

describe("createDeliveryAudioLog", () => {
  test("removes final-frame padding while preserving the signed stream clock", () => {
    const log: IDeliveryAudioLog = createDeliveryAudioLog();
    log.push("An unrelated decoder status line");
    assert.equal(log.format(), undefined);
    log.push(FIRST);
    assert.deepEqual(log.format(), { channels: 2, sampleRate: 8 });
    log.push(SECOND);
    assert.deepEqual(log.finish(3, PCM, { timescale: 8, duration: 6 }), {
      success: true,
      index: 3,
      start: { ticks: -2, timeBase: [1, 8] },
      end: { ticks: 4, timeBase: [1, 8] },
      sampleRate: 8,
      continuous: true,
      trailingPadding: 2,
      observations: [
        {
          detector: "silence",
          start: { ticks: 1, timeBase: [1, 8] },
          end: null,
        },
      ],
    });
  });

  test("keeps a discontinuity visible and withholds silence across its gap", () => {
    const log: IDeliveryAudioLog = createDeliveryAudioLog();
    log.push(FIRST);
    log.push(SECOND.replace("pts:2 pts_time:0.25", "pts:3 pts_time:0.375"));
    const result = log.finish(0, PCM, undefined);
    assert.ok(result.success);
    assert.equal(result.continuous, false);
    assert.deepEqual(result.end, { ticks: 7, timeBase: [1, 8] });
    assert.deepEqual(result.observations, []);
  });

  test("reports incomplete evidence and independent PCM or clock disagreements", () => {
    const log: IDeliveryAudioLog = createDeliveryAudioLog();
    assert.deepEqual(log.finish(0, PCM, undefined), {
      success: false,
      type: "uncovered",
      reason: "Incomplete or invalid audio frame evidence",
    });
    log.push(FIRST);
    log.push(SECOND);
    assert.deepEqual(log.finish(0, { ...PCM, sampleFrames: 7 }, undefined), {
      success: false,
      type: "uncovered",
      reason: "Decoded audio samples and frame evidence do not agree",
    });
    assert.deepEqual(log.finish(0, PCM, { timescale: 16, duration: 8 }), {
      success: false,
      type: "uncovered",
      reason: "The container and decoded audio clocks differ",
    });
  });
});
