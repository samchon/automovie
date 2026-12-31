import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readDeliveryStreams } from "./readDeliveryStreams";

describe("readDeliveryStreams", () => {
  /** A log of these input streams, with an output that lists another codec. */
  function log(...streams: string[]): string {
    return [
      "[info] Input #0, mov,mp4,m4a,3gp,3g2,mj2, from 'film.mp4':",
      ...streams.map(
        (stream: string, index: number): string =>
          `[info]   Stream #0:${index}[0x${index + 1}](und): ${stream}`,
      ),
      "[info] Stream mapping:",
      "[info]   Stream #0:0 -> #0:0 (copy)",
      "[info] Output #0, null, to 'pipe:':",
      "[info]   Stream #0:0(und): Video: other, gray, 1x1",
    ].join("\r\n");
  }

  test("Skip unused delivery log parsing and share stream and movie reads", () => {
    for (const count of [8, 16]) {
      const input = log("Video: png, rgb24, 16x12, 64x32");
      for (const end of ["Stream mapping:", "Output #0,"]) {
        const listing = input.replace("Stream mapping:", end) + "\n  Stream #0:9: bad".repeat(count);
        assert.deepEqual(readDeliveryStreams(listing), [{
          codec_type: "video", codec_name: "png", pix_fmt: "rgb24", width: 16, height: 12,
        }]);
      }
    }
  });

  test("reads codec, raster, pixel format and colour by FFprobe's names", () => {
    const base = { codec_type: "video", width: 64, height: 48 };
    assert.deepEqual(
      readDeliveryStreams(
        log(
          "Video: hevc (Main 10) (hvc1 / 0x31637668), yuv420p10le(tv, bt2020nc/bt2020/smpte2084, progressive), 64x48 [SAR 1:1 DAR 4:3], 8 kb/s, 24 fps, 24 tbr, 24 tbn (default)",
          "Video: prores (HQ) (apch / 0x68637061), yuv422p10le(bt709, progressive), 64x48, 24 fps",
          "Video: png (png / 0x20676E70), rgba(pc), 64x48, 24 fps",
        ),
      ),
      [
        {
          ...base,
          codec_name: "hevc",
          pix_fmt: "yuv420p10le",
          color_range: "tv",
          color_space: "bt2020nc",
          color_primaries: "bt2020",
          color_transfer: "smpte2084",
        },
        {
          ...base,
          codec_name: "prores",
          pix_fmt: "yuv422p10le",
          color_space: "bt709",
          color_primaries: "bt709",
          color_transfer: "bt709",
        },
        { ...base, codec_name: "png", pix_fmt: "rgba", color_range: "pc" },
      ],
    );
  });

  test("counts the channels of any layout", () => {
    for (const [layout, channels] of [
      ["mono", 1],
      ["stereo", 2],
      ["quad", 4],
      ["5.1(side)", 6],
      ["7.1.4", 12],
      ["3 channels", 3],
      ["ambisonic 1", undefined],
    ] as const)
      assert.deepEqual(
        readDeliveryStreams(
          log(`Audio: pcm_s24le (in24 / 0x34326E69), 48000 Hz, ${layout}, s32 (24 bit), 2304 kb/s`),
        ),
        [
          {
            codec_type: "audio",
            codec_name: "pcm_s24le",
            sample_rate: "48000",
            channel_layout: layout,
            ...(channels === undefined ? {} : { channels }),
          },
        ],
      );
  });

  test("names a stream of another kind and refuses a log without streams", () => {
    assert.deepEqual(
      readDeliveryStreams(log("Data: bin_data (text / 0x74786574)")),
      [{ codec_type: "data", codec_name: "bin_data" }],
    );
    assert.throws(() => readDeliveryStreams(log()), /listed no stream of the file/u);
    assert.throws(() => readDeliveryStreams(""), /listed no stream of the file/u);
  });
});
