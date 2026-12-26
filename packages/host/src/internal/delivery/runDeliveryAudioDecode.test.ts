import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { writeDeliveryMp4Header } from "../test/cli/writeDeliveryMp4Header";
import type { runFfmpeg } from "../ffmpeg/runFfmpeg";
import { prepareDeliveryAudioTracks } from "./prepareDeliveryAudioTracks";
import { runDeliveryAudioDecode } from "./runDeliveryAudioDecode";

const SILENCE: IAutoMovieDeliveryContentAudit.IThresholds["silence"] = {
  minimumDuration: { ticks: 1, timeBase: [1, 8] },
  maximumAmplitude: 0.05,
};

describe("runDeliveryAudioDecode", () => {
  test("decodes the container's audio track and separates codec padding by its presented span", async () => {
    // An 8 Hz track of two 4-sample frames whose edit presents 6 samples after
    // 1 priming sample: its 6-tick segment on an 8 Hz movie clock ends a whole
    // tick before the 7 samples after priming, so it trims.
    await withFile(
      writeDeliveryMp4Header({
        movieTimescale: 8,
        timescale: 8,
        samples: [[2, 4]],
        edit: { segment: 6, mediaTime: 1 },
      }),
      async (file: string): Promise<void> => {
        const run: typeof runFfmpeg = async (_binary, _args, _accept, output): Promise<string> => {
          output?.stderr?.(
            "[Parsed_ashowinfo_1 @ 0x1] n:0 pts:-1 pts_time:-0.125 fmt:flt channels:2 chlayout:stereo rate:8 nb_samples:4 checksum:00000000\n" +
              "[Parsed_ashowinfo_1 @ 0x1] n:1 pts:3 pts_time:0.375 fmt:flt channels:2 chlayout:stereo rate:8 nb_samples:4 checksum:00000000\n",
          );
          output?.stdout?.(Buffer.alloc(8 * 8, 0x3f));
          return "";
        };
        const readTrack = await prepareDeliveryAudioTracks(file);
        const stream = await runDeliveryAudioDecode("ffmpeg", file, { streamIndex: 1, order: 0, track: readTrack(1) }, SILENCE, run);
        assert.ok(stream.success);
        assert.equal(stream.index, 1);
        assert.deepEqual(stream.end, { ticks: 5, timeBase: [1, 8] });
        assert.equal(stream.trailingPadding, 2);
      },
    );
  });

  test("reports why the container's span is unknown without running FFmpeg", async () => {
    await withFile(
      writeDeliveryMp4Header({ movieTimescale: 24, timescale: 8, samples: [[2, 4]] }),
      async (file: string): Promise<void> => {
        let runs: number = 0;
        const run: typeof runFfmpeg = async (): Promise<string> => {
          runs += 1;
          return "";
        };
        const readTrack = await prepareDeliveryAudioTracks(file);
        assert.deepEqual(await runDeliveryAudioDecode("ffmpeg", file, { streamIndex: 0, order: 0, track: readTrack(0) }, SILENCE, run), {
          success: false,
          type: "uncovered",
          reason: "The selected track is not audio",
        });
        assert.equal(runs, 0);
      },
    );
  });
});

async function withFile(bytes: Buffer, run: (file: string) => Promise<void>): Promise<void> {
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-audio-decode-"));
  try {
    const file: string = path.join(root, "film.mp4");
    await fs.writeFile(file, bytes);
    await run(file);
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
