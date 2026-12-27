import type { IAutoMovieSoundLayout, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISoundStage } from "./ISoundStage";
import { prepareSoundStage } from "./prepareSoundStage";
import { prepareSpeakerPanner } from "./prepareSpeakerPanner";
import { speakerDirection } from "./speakerDirection";

function speaker(label: string, azimuthDegrees: number, elevationDegrees: number = 0): IAutoMovieSoundLayout.ISpeaker {
  return { label, azimuthDegrees, elevationDegrees };
}

/** ITU-R BS.2051 system B, 0+5+0, with its low-frequency channel. */
const FIVE: IAutoMovieSoundLayout = { speakers: [
  speaker("M+030", 30), speaker("M-030", -30), speaker("M+000", 0),
  { ...speaker("LFE1", 45, -30), lowFrequencyEffects: true },
  speaker("M+110", 110), speaker("M-110", -110),
] };

const DOME: IAutoMovieSoundLayout = { speakers: [
  ...FIVE.speakers, speaker("U+045", 45, 45), speaker("U-045", -45, 45), speaker("U+135", 135, 45), speaker("U-135", -135, 45),
] };

function gains(stage: ISoundStage, direction: IAutoMovieVector3): number[] {
  const out: Float64Array = new Float64Array(stage.channels);
  stage.place(direction, out);
  return [...out];
}

function toward(azimuth: number, elevation: number = 0): IAutoMovieVector3 {
  return speakerDirection(speaker("source", azimuth, elevation));
}

function close(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  for (const [n, value] of actual.entries()) assert.ok(Math.abs(value - expected[n]!) < 1e-6, `${actual} is not ${expected}`);
}

describe("prepareSoundStage", (): void => {
  test("a source at a loudspeaker is heard from that one alone, and none is heard from the low-frequency channel", (): void => {
    for (const layout of [FIVE, DOME]) {
      const stage: ISoundStage = prepareSoundStage(layout);
      for (const [n, declared] of layout.speakers.entries())
        if (!declared.lowFrequencyEffects)
          close(gains(stage, speakerDirection(declared)), layout.speakers.map((_, m): number => (m === n ? 1 : 0)));
    }
  });

  test("the gains keep the power and lean to the source in every direction, for any number of loudspeakers", (): void => {
    const single: IAutoMovieSoundLayout = { speakers: [speaker("M+000", 0)] };
    const pair: IAutoMovieSoundLayout = { speakers: [speaker("M+030", 30), speaker("M-030", -30)] };
    const uneven: IAutoMovieSoundLayout = { speakers: [speaker("a", 17, 3), speaker("b", 160, 40), speaker("c", -75, -20)] };
    for (const layout of [single, pair, FIVE, DOME, uneven]) {
      const stage: ISoundStage = prepareSoundStage(layout);
      for (let azimuth: number = -180; azimuth < 180; azimuth += 13)
        for (let elevation: number = -90; elevation <= 90; elevation += 15) {
          const heard: number[] = gains(stage, toward(azimuth, elevation));
          assert.ok(Math.abs(heard.reduce((sum, gain): number => sum + gain * gain, 0) - 1) < 1e-9);
          assert.ok(heard.every((gain): boolean => gain >= 0));
        }
    }
    // Halfway between two loudspeakers both are equal, and a mirrored source mirrors the gains.
    close(gains(prepareSoundStage(pair), toward(0)), [Math.SQRT1_2, Math.SQRT1_2]);
    close(gains(prepareSoundStage(FIVE), toward(180)), [0, 0, 0, 0, Math.SQRT1_2, Math.SQRT1_2]);
    const [left, right]: number[][] = [gains(prepareSoundStage(FIVE), toward(70, 20)), gains(prepareSoundStage(FIVE), toward(-70, 20))];
    close([left![0]!, left![1]!, left![4]!, left![5]!], [right![1]!, right![0]!, right![5]!, right![4]!]);
    assert.ok(left![0]! > left![1]! && left![4]! > left![5]!);
  });

  test("the share of a source that lies in no direction is spread over the loudspeakers", (): void => {
    const stage: ISoundStage = prepareSoundStage(FIVE);
    const even: number = Math.sqrt(1 / 5);
    close(gains(stage, { x: 0, y: 0, z: 0 }), [even, even, even, 0, even, even]);
    // Half of the power comes from straight ahead.
    const half: number = Math.sqrt(0.1);
    close(gains(stage, { x: 0, y: 0, z: -Math.SQRT1_2 }), [half, half, Math.sqrt(0.6), 0, half, half]);
    close(stage.everywhere, [1, 1, 1, 0, 1, 1].map((full): number => full * Math.sqrt(2 / 5)));
  });

  test("without a layout the pair hears the sideways share alone", (): void => {
    const stage: ISoundStage = prepareSoundStage(undefined);
    close(gains(stage, { x: 0.28, y: 0, z: 0.96 }), [0.6, 0.8]);
    assert.deepEqual(stage.everywhere, [1, 1]);
  });

  test("refuses a layout without a full-range loudspeaker or with a name used twice", (): void => {
    assert.throws((): unknown => prepareSoundStage({ speakers: [FIVE.speakers[3]!] }), /whole range/);
    assert.throws((): unknown => prepareSoundStage({ speakers: [speaker("a", 0), speaker("a", 90)] }), /own label/);
  });

  test("prepareSpeakerPanner reads each direction coordinate once regardless of speaker count and stays bit-stable", (): void => {
    for (const layout of [FIVE, DOME]) {
      const full = layout.speakers
        .filter(({ lowFrequencyEffects }): boolean => !lowFrequencyEffects)
        .map(speakerDirection);
      const pan = prepareSpeakerPanner(full);
      const dir: IAutoMovieVector3 = toward(37, 21);
      let xReads: number = 0;
      let yReads: number = 0;
      let zReads: number = 0;
      const tracked: IAutoMovieVector3 = {
        get x(): number {
          ++xReads;
          return dir.x;
        },
        get y(): number {
          ++yReads;
          return dir.y;
        },
        get z(): number {
          ++zReads;
          return dir.z;
        },
      };
      const first: readonly number[] = pan(tracked);
      assert.equal(xReads, 1);
      assert.equal(yReads, 1);
      assert.equal(zReads, 1);
      const second: readonly number[] = pan(dir);
      assert.equal(first.length, second.length);
      for (let i: number = 0; i < first.length; ++i)
        assert.ok(Object.is(first[i], second[i]), `gain[${i}]`);
      // Returned arrays are independent per call.
      const other: readonly number[] = pan(toward(-120, -15));
      for (let i: number = 0; i < first.length; ++i)
        assert.ok(Object.is(first[i], second[i]), `independent[${i}]`);
      assert.ok(other.some((g, i): boolean => g !== first[i]));
    }
  });
});
