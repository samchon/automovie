import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMp4Edit } from "./IMp4Edit";
import type { IMp4Presentation } from "./IMp4Presentation";
import type { IMp4PresentationSegment } from "./IMp4PresentationSegment";
import { presentMp4Track } from "./presentMp4Track";

describe("presentMp4Track", () => {
  test("adds a pause and two parts of the media in order", () => {
    // A 1000 Hz movie clock and 48 kHz sound of 200,000 samples: half a second
    // of nothing, one second after 1024 priming samples, then a quarter second
    // from the sample 96,000.
    const presentation: IMp4Presentation = present(200_000, [
      [500, -1],
      [1000, 1024],
      [250, 96_000],
    ]);
    assert.equal(presentation.scale, 48_000_000n);
    assert.equal(seconds(presentation, presentation.duration), 1.75);
    assert.equal(seconds(presentation, presentation.media), 1.25);
    assert.equal(presentation.priming, 1024n * 1000n);
    assert.deepEqual(
      presentation.segments.map((segment: IMp4PresentationSegment) => [
        seconds(presentation, segment.start),
        segment.mediaTime,
      ]),
      [
        [0, null],
        [0.5, 1024n * 1000n],
        [1.5, 96_000n * 1000n],
      ],
    );
  });

  test("presents the whole media without an edit", () => {
    const presentation: IMp4Presentation = present(72_000, []);
    assert.equal(seconds(presentation, presentation.duration), 1.5);
    assert.equal(presentation.priming, 0n);
  });

  test("ends an edit at the media's end when it lies within one movie tick or before it", () => {
    // 102,400 samples are 2133.33 ms. 2133 ms ends a third of a tick early and
    // 2140 ms late: both are the end. 2132 ms ends 1.33 ticks early and trims.
    for (const [milliseconds, samples] of [
      [2133, 102_400],
      [2140, 102_400],
      [2132, 102_336],
    ] as const)
      assert.equal(present(102_400, [[milliseconds, 0]]).duration, BigInt(samples) * 1000n);
  });

  test("keeps the stated length and the rate of an edit that is not played at 1", () => {
    // A held picture, then half speed: neither is shortened by the media's end.
    const presentation: IMp4Presentation = present(48_000, [
      [3000, 0, 0, 0],
      [2000, 0, 0, 0x8000],
    ]);
    assert.deepEqual(
      presentation.segments.map(({ rate }: IMp4PresentationSegment): number => rate),
      [0, 0.5],
    );
    assert.equal(seconds(presentation, presentation.duration), 5);
  });

  test("presents nothing from a media time at the end, and refuses one below -1", () => {
    assert.equal(present(48_000, [[10, 48_000]]).duration, 0n);
    assert.throws((): IMp4Presentation => present(48_000, [[10, -2]]), /media time -2/u);
  });
});

function present(
  duration: number,
  edits: readonly (readonly [number, number, number?, number?])[],
): IMp4Presentation {
  return presentMp4Track(1000, {
    timescale: 48_000,
    samples: { duration },
    edits: edits.map(
      ([segment, mediaTime, integer, fraction]): IMp4Edit => ({
        segmentDuration: BigInt(segment),
        mediaTime: BigInt(mediaTime),
        mediaRateInteger: integer ?? 1,
        // Read as a signed half-word, as the box reader stores it.
        mediaRateFraction: ((fraction ?? 0) << 16) >> 16,
      }),
    ),
  });
}

function seconds(presentation: IMp4Presentation, ticks: bigint): number {
  return Number(ticks) / Number(presentation.scale);
}
