import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { speechEndFrame } from "./speechEndFrame";
import {
  throwsError,
} from "../../../../../tooling/test-runner/src/support/throwsError";

describe("speechEndFrame", (): void => {
  const film = { fps: 24, sampleRate: 48_000 as const };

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
      throwsError(() => speechEndFrame(clock, 0, 0)),
      true,
      "empty",
    );
  });
});
