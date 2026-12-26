import type { IAutoMovieResult, IAutoMovieDeliveryDecodeError } from "@automovie/interface";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { writeDeliveryMp4Header } from "../test/cli/writeDeliveryMp4Header";
import { writeMp4Box } from "../test/mp4/writeMp4Box";
import { writeMp4Movie } from "../test/mp4/writeMp4Movie";
import { writeMp4Track } from "../test/mp4/writeMp4Track";
import type { IDeliveryAudioTiming } from "./IDeliveryAudioTiming";
import { prepareDeliveryAudioTracks } from "./prepareDeliveryAudioTracks";

/** 472 AAC frames of 1024 samples on a 48 kHz media clock: 483,328 samples. */
const SAMPLES: readonly (readonly [number, number])[] = [[472, 1024]];

describe("prepareDeliveryAudioTracks", () => {
  test("presents the whole sample table when the track has no edit", async () => {
    assert.deepEqual(await read({}), { success: true, value: { timescale: 48_000, duration: 483_328 } });
  });

  test("reads a shortened last sample from the sample table", async () => {
    assert.deepEqual(await read({ samples: [[471, 1024], [1, 400]] }), {
      success: true,
      value: { timescale: 48_000, duration: 471 * 1024 + 400 },
    });
  });

  test("subtracts priming and reads an edit within one movie tick of the media end as that end", async () => {
    // 482,304 presented samples are 241.152 ticks of the 24 Hz movie clock,
    // written as 241: (482304 * 24 - 241 * 48000) = 7296 < 48000.
    assert.deepEqual(await read({ edit: { segment: 241, mediaTime: 1024 } }), {
      success: true,
      value: { timescale: 48_000, duration: 482_304 },
    });
  });

  test("trims at an edit that ends a whole movie tick or more before the media end", async () => {
    // 200 ticks at 24 Hz are 400,000 samples after the 1024 priming samples.
    assert.deepEqual(await read({ edit: { segment: 200, mediaTime: 1024 } }), {
      success: true,
      value: { timescale: 48_000, duration: 400_000 },
    });
    // 241 ticks of a 25 Hz clock are 462,720 samples, rounded half up from
    // 241 * 48000 / 25 = 462,720 exactly.
    assert.deepEqual(await read({ movieTimescale: 25, edit: { segment: 241, mediaTime: 0 } }), {
      success: true,
      value: { timescale: 48_000, duration: 462_720 },
    });
  });

  test("counts the sound of every edit and none for a pause", async () => {
    // Half a second of nothing, then 24 and 6 ticks of a 24 Hz movie clock:
    // 1.25 s of sound at 48 kHz.
    const track = { handler: "soun", timescale: 48_000, times: SAMPLES };
    await withMovie(
      writeMp4Track({ ...track, edits: [[12, -1], [24, 1024], [6, 96_000]] }),
      async (file: string): Promise<void> => {
        assert.deepEqual((await prepareDeliveryAudioTracks(file))(0), {
          success: true,
          value: { timescale: 48_000, duration: 60_000 },
        });
      },
    );
    await withMovie(
      writeMp4Track({ ...track, edits: [[24, 0], [24, 0, 32_768]] }),
      async (file: string): Promise<void> => {
        assert.deepEqual(
          (await prepareDeliveryAudioTracks(file))(0),
          unavailable(0, "An audio edit plays at the rate 0.5, not at 1"),
        );
      },
    );
  });

  test("refuses an only edit without a length and one that is a pause", async () => {
    for (const edit of [
      { segment: 0, mediaTime: 1024 },
      { segment: 241, mediaTime: -1 },
    ])
      assert.deepEqual(await read({ edit }), unavailable(1, "The audio track presents no sound"));
  });

  test("refuses a selected stream that is absent or not audio", async () => {
    assert.deepEqual(await read({ streamIndex: 2 }), unavailable(2, "The audio track is not listed"));
    assert.deepEqual(await read({ streamIndex: 0 }), unavailable(0, "The selected track is not audio"));
  });

  test("refuses an edit that skips the whole track", async () => {
    assert.deepEqual(await read({ edit: { segment: 1, mediaTime: 483_328 } }),
      unavailable(1, "The audio track presents no sound"));
  });

  test("explains a file without a movie box and an unreadable file", async () => {
    await withFile(Buffer.alloc(0), async (file: string): Promise<void> => {
      const readTrack = await prepareDeliveryAudioTracks(file);
      for (const index of [1, 3])
        assert.deepEqual(readTrack(index), unavailable(index, "The delivery has no MP4 movie box"));
    });
    await withFile(Buffer.from("not an mp4 file"), async (file: string): Promise<void> => {
      const result: IAutoMovieResult<IDeliveryAudioTiming, IAutoMovieDeliveryDecodeError, null> = (await prepareDeliveryAudioTracks(file))(1);
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.match(
        result.errors[0]!.reason,
        /^The delivery's MP4 audio timing could not be read: the .* box overruns its parent$/u,
      );
    });
  });
});

function unavailable(streamIndex: number, reason: string): IAutoMovieResult<IDeliveryAudioTiming, IAutoMovieDeliveryDecodeError, null> {
  return {
    success: false,
    value: null,
    errors: [{
      domain: "inspection", kind: "delivery-decode", severity: "error",
      path: `streams[${streamIndex}]`, value: streamIndex,
      expected: "A selected MP4 audio track with a positive presented duration",
      reason,
      fix: "Select the intended audio stream or regenerate the delivery with complete audio timing",
    }],
  };
}

async function read(props: {
  movieTimescale?: number;
  samples?: readonly (readonly [number, number])[];
  edit?: { segment: number; mediaTime: number };
  streamIndex?: number;
}): Promise<IAutoMovieResult<IDeliveryAudioTiming, IAutoMovieDeliveryDecodeError, null>> {
  const bytes: Buffer = writeDeliveryMp4Header({
    movieTimescale: props.movieTimescale ?? 24,
    timescale: 48_000,
    samples: props.samples ?? SAMPLES,
    ...(props.edit === undefined ? {} : { edit: props.edit }),
  });
  let result: IAutoMovieResult<IDeliveryAudioTiming, IAutoMovieDeliveryDecodeError, null> | undefined;
  await withFile(bytes, async (file: string): Promise<void> => {
    result = (await prepareDeliveryAudioTracks(file))(props.streamIndex ?? 1);
  });
  return result!;
}

async function withMovie(track: Buffer, run: (file: string) => Promise<void>): Promise<void> {
  await withFile(writeMp4Box("moov", writeMp4Movie(24, track)), run);
}

async function withFile(bytes: Buffer, run: (file: string) => Promise<void>): Promise<void> {
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-audio-track-"));
  try {
    const file: string = path.join(root, "film.mp4");
    await fs.writeFile(file, bytes);
    await run(file);
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
