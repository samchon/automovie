import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readDeliveryDecode } from "./readDeliveryDecode";

/** Four frames at 24 fps on a 1/24 s clock: one tick per frame. */
const EXPECTED = { frameRate: [24, 1] as const, frameCount: 4 };
const TIME_BASE: IAutoMovieDeliveryContentAudit.Ratio = [1, 24];

describe("readDeliveryDecode", () => {
  test("reads a continuous native grid and reports a missing audio stream from a complete listing", async () => {
    const decoded = await readDeliveryDecode(log({ streams: ["Video"] }), EXPECTED);
    assert.deepEqual(decoded, {
      video: {
        success: true,
        index: 0,
        start: { ticks: 0, timeBase: TIME_BASE },
        end: { ticks: 4, timeBase: TIME_BASE },
        continuous: true,
        observations: [],
      },
      audio: [],
      audioIndices: [],
    });
  });

  test("names each listed audio stream for a pass of its own", async () => {
    const decoded = await readDeliveryDecode(
      log({ streams: ["Audio", "Video", "Audio"] }),
      EXPECTED,
    );
    assert.deepEqual(decoded.audioIndices, [0, 2]);
    assert.equal(decoded.video.success && decoded.video.index, 1);
    const waiting: IAutoMovieDeliveryContentAudit.IStream = {
      success: false,
      type: "uncovered",
      reason: "The listed audio stream has not been decoded",
    };
    assert.deepEqual(decoded.audio, [waiting, waiting]);
  });

  test("refuses to call audio missing when the input listing never ended", async () => {
    const decoded = await readDeliveryDecode(
      log({ streams: ["Video"], mapping: false }),
      EXPECTED,
    );
    const unlisted: IAutoMovieDeliveryContentAudit.IStream = {
      success: false,
      type: "uncovered",
      reason: "The delivery input stream listing was incomplete",
    };
    assert.deepEqual(decoded.audio, [unlisted]);
    // Each ordered track is uncovered, and none is called missing.
    assert.deepEqual(
      (
        await readDeliveryDecode(log({ streams: ["Video"], mapping: false }), {
          ...EXPECTED,
          sounds: [{ role: "mix" }, { role: "commentary" }],
        })
      ).audio,
      [unlisted, unlisted],
    );
    // The partial listing still names the video stream its frames belong to.
    assert.equal(decoded.video.success && decoded.video.index, 0);
  });

  test("reports a listed input without video as missing video", async () => {
    const decoded = await readDeliveryDecode(log({ streams: ["Audio"] }), EXPECTED);
    assert.deepEqual(decoded.video, { success: false, type: "missing" });
    assert.deepEqual(decoded.audioIndices, [0]);
  });

  test("marks a grid off the expected count or step as discontinuous and ignores its markers", async () => {
    const short = await readDeliveryDecode(
      log({ streams: ["Video"], frames: 3, markers: [[1, "black_start", "0.0416667"]] }),
      EXPECTED,
    );
    assert.equal(short.video.success && short.video.continuous, false);
    assert.deepEqual(short.video.success && short.video.observations, []);
    const doubled = await readDeliveryDecode(
      log({ streams: ["Video"], timeBase: [1, 48], duration: 1 }),
      EXPECTED,
    );
    assert.equal(doubled.video.success && doubled.video.continuous, false);
  });

  test("resolves black and freeze transitions to exact frame starts and leaves one open at the end", async () => {
    // Freeze markers carry the start's printed time on a later frame.
    const decoded = await readDeliveryDecode(
      log({
        streams: ["Video"],
        markers: [
          [1, "black_start", pts(1)],
          [2, "black_end", pts(2)],
          [3, "freezedetect.freeze_start", pts(0)],
          [3, "black_start", pts(3)],
        ],
      }),
      EXPECTED,
    );
    assert.deepEqual(decoded.video.success && decoded.video.observations, [
      { detector: "black", start: { ticks: 1, timeBase: TIME_BASE }, end: { ticks: 2, timeBase: TIME_BASE } },
      { detector: "black", start: { ticks: 3, timeBase: TIME_BASE }, end: null },
      { detector: "frozen", start: { ticks: 0, timeBase: TIME_BASE }, end: null },
    ]);
  });

  test("drops a freeze shorter than two frames but keeps a two-frame one", async () => {
    const decoded = await readDeliveryDecode(
      log({
        streams: ["Video"],
        markers: [
          [1, "freezedetect.freeze_start", pts(0)],
          [1, "freezedetect.freeze_end", pts(1)],
          [2, "freezedetect.freeze_start", pts(1)],
          [3, "freezedetect.freeze_end", pts(3)],
        ],
      }),
      EXPECTED,
    );
    assert.deepEqual(decoded.video.success && decoded.video.observations, [
      { detector: "frozen", start: { ticks: 1, timeBase: TIME_BASE }, end: { ticks: 3, timeBase: TIME_BASE } },
    ]);
  });

  test("refuses unpaired, repeated or misplaced markers as ambiguous", async () => {
    const cases: readonly (readonly [number, string, string])[][] = [
      [[2, "black_end", pts(2)]],
      [[1, "black_start", pts(1)], [2, "black_start", pts(2)]],
      [[1, "black_start", pts(1)], [1, "black_end", pts(1)]],
      [[1, "black_start", pts(2)]],
      [[1, "freezedetect.freeze_start", pts(2)]],
    ];
    const texts: string[] = cases.map((markers): string => log({ streams: ["Video"], markers }));
    // A marker carried by a frame the decoder never showed.
    texts.push(
      log({ streams: ["Video"] }) +
        "\n[Parsed_metadata_2 @ 0x2] frame:9    pts:9      pts_time:0.375" +
        "\n[Parsed_metadata_2 @ 0x2] lavfi.black_start=0.375",
    );
    for (const text of texts) {
      const decoded = await readDeliveryDecode(text, EXPECTED);
      assert.deepEqual(decoded.video, {
        success: false,
        type: "uncovered",
        reason: "Ambiguous or incomplete video detector markers",
      });
    }
  });

  test("refuses malformed frame evidence", async () => {
    const cases: readonly string[] = [
      // A zero frame duration.
      log({ streams: ["Video"], duration: 0 }),
      // A second time base.
      log({ streams: ["Video"] }) + "\n" + showinfo("config in time_base: 1/24, frame_rate: 24/1"),
      // A marker before any carrier frame line.
      log({ streams: ["Video"] }).replace(
        "Stream mapping:",
        "Stream mapping:\n[Parsed_metadata_2 @ 0x1] lavfi.black_start=0",
      ),
      // A frame row the grammar does not admit.
      log({ streams: ["Video"] }) + "\n" + showinfo("n:   4 pts: x"),
      // No frames at all.
      log({ streams: ["Video"], frames: 0 }),
    ];
    for (const text of cases)
      assert.deepEqual((await readDeliveryDecode(text, EXPECTED)).video, {
        success: false,
        type: "uncovered",
        reason: "Incomplete or invalid decoder frame evidence",
      });
  });
});

/** The printed `pts_time` of a frame on the 1/24 clock. */
function pts(index: number): string {
  return String(index / 24);
}

function showinfo(text: string): string {
  return "[Parsed_showinfo_1 @ 0x1] " + text;
}

/** An FFmpeg stderr of a delivery decode with showinfo and metadata filters. */
function log(props: {
  streams: readonly ("Video" | "Audio")[];
  mapping?: boolean;
  frames?: number;
  timeBase?: readonly [number, number];
  duration?: number;
  markers?: readonly (readonly [frame: number, key: string, value: string])[];
}): string {
  const lines: string[] = ["ffmpeg version n7.1", "Input #0, mov,mp4,m4a,3gp,3g2,mj2, from 'film.mp4':"];
  for (const [index, kind] of props.streams.entries())
    lines.push(`  Stream #0:${index}[0x${index + 1}](und): ${kind}: codec, details`);
  if (props.mapping !== false) lines.push("Stream mapping:");
  const [numerator, denominator] = props.timeBase ?? TIME_BASE;
  lines.push(showinfo(`config in time_base: ${numerator}/${denominator}, frame_rate: 24/1`));
  const duration: number = props.duration ?? 1;
  for (let frame: number = 0; frame < (props.frames ?? 4); ++frame) {
    lines.push(
      showinfo(`n:${String(frame).padStart(4)} pts:${String(frame * duration).padStart(7)} pts_time:${pts(frame)} duration:${String(duration).padStart(7)} pos: 48`),
    );
    lines.push(`[Parsed_metadata_2 @ 0x2] frame:${frame}    pts:${frame * duration}      pts_time:${pts(frame)}`);
    for (const [at, key, value] of props.markers ?? [])
      if (at === frame) lines.push(`[Parsed_metadata_2 @ 0x2] lavfi.${key}=${value}`);
  }
  return lines.join("\n");
}
