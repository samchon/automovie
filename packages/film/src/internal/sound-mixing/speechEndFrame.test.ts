import { throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { speechEndFrame } from "./speechEndFrame";

describe("speechEndFrame", (): void => {
  const film = { fps: 24, sampleRate: 48_000 as const };

  test("an addressable frame may follow an exact sample sum beyond the safe numeric ticks", (): void => {
    // Start tick 2^53 - 2 and three more samples. The next even tick is 2^53 + 2.
    const frame = 4_503_599_627_370_495;
    const clock = { fps: 1, sampleRate: 2 };
    assert.equal(speechEndFrame(clock, frame, 3), frame + 2);
    assert.throws(() => speechEndFrame(clock, frame + 1, 1), /safe|representable/u);
  });

  test("ends at the first frame boundary at or after the last sample (2000 samples per frame)", (): void => {
    assert.equal(speechEndFrame(film, 0, 2000), 1);
    assert.equal(speechEndFrame(film, 0, 2001), 2);
    assert.equal(speechEndFrame(film, 10, 1), 11);
    assert.equal(speechEndFrame(film, 10, 48_000), 34);
  });

  test("reads NTSC boundaries rounded to the nearest tick", (): void => {
    // 30000/1001 fps: frame 1 starts at round(1601.6) = 1602 ticks.
    const ntsc = { fps: 30000 / 1001, frameRate: { numerator: 30000, denominator: 1001 }, sampleRate: 48_000 as const };
    assert.equal(speechEndFrame(ntsc, 0, 1602), 1);
    assert.equal(speechEndFrame(ntsc, 0, 1603), 2);
  });

  test("refuses an empty span", (): void => {
    assert.throws((): number => speechEndFrame(film, 0, 0), /positive whole sample count/);
  });

  test("rounds the last speech sample up to a frame boundary", (): void => {
    const clock: Parameters<typeof speechEndFrame>[0] = {
      fps: 30,
      sampleRate: 48000,
    };
    assert.deepEqual(
      speechEndFrame(clock, 0, 48000),
      30,
      "one second",
    );
    assert.deepEqual(
      speechEndFrame(clock, 0, 1),
      1,
      "one sample",
    );
    assert.deepEqual(
      speechEndFrame(clock, 30, 24000),
      45,
      "half second later",
    );
    assert.equal(
      throwsError(() => speechEndFrame(clock, 0, 0), "positive whole sample count"),
      true,
      "empty",
    );
    assert.equal(
      throwsError(
        () => {
          throw new TypeError("unrelated failure");
        },
        "positive whole sample count",
      ),
      false,
      "unrelated TypeError must not satisfy the refusal check",
    );
  });
});
