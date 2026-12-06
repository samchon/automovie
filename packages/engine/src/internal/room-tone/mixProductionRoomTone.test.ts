import type {
  IAutoMovieProductionRoomTone,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mixProductionRoomTone } from "./mixProductionRoomTone";

/** The contract's fixed PCM rate. */
const RATE: number = 48_000;
/** Half a second of film at 24 fps. */
const FRAMES: number = 12;

function bed(over: Partial<IAutoMovieProductionRoomTone>): IAutoMovieProductionRoomTone {
  return { id: "a", startFrame: 0, endFrame: FRAMES, levelDbfs: -20, tiltDbPerOctave: -3, seed: 1, ...over };
}

function plan(roomTone: IAutoMovieProductionRoomTone[]): IAutoMovieProductionSoundPlan {
  return { sampleRate: RATE, fps: 24, totalFrames: FRAMES, roomTone } as unknown as IAutoMovieProductionSoundPlan;
}

function mix(roomTone: IAutoMovieProductionRoomTone[]): Float32Array {
  const pcm: Float32Array = new Float32Array(RATE);
  mixProductionRoomTone(pcm, plan(roomTone));
  return pcm;
}

describe("mixProductionRoomTone", (): void => {
  test("adds the same deterministic bed to both channels inside its frames", (): void => {
    const pcm: Float32Array = mix([bed({ startFrame: 3, endFrame: 9 })]);
    for (let at: number = 0; at < pcm.length / 2; ++at) assert.equal(pcm[2 * at], pcm[2 * at + 1]);
    // Frames 3 and 9 at 24 fps are ticks 6,000 and 18,000 at 48 kHz.
    assert.equal(pcm[2 * 5_999], 0);
    assert.notEqual(pcm[2 * 12_000], 0);
    assert.equal(pcm[2 * 18_000], 0);
    assert.deepEqual(mix([bed({ startFrame: 3, endFrame: 9 })]), pcm);
  });

  test("brings the bed's RMS to its level away from the fades", (): void => {
    const pcm: Float32Array = mix([bed({ levelDbfs: -20 })]);
    let sum: number = 0;
    let count: number = 0;
    for (let at: number = 4_800; at < 19_200; ++at, ++count) sum += pcm[2 * at]! ** 2;
    const dbfs: number = 10 * Math.log10(sum / count);
    assert.ok(Math.abs(dbfs + 20) < 1, `${dbfs} dBFS`);
  });

  test("beds of one tilt share a bank but not its history: each mixes as if alone", (): void => {
    const a: IAutoMovieProductionRoomTone = bed({ endFrame: 4 });
    const b: IAutoMovieProductionRoomTone = bed({ id: "b", startFrame: 7, endFrame: FRAMES, seed: 2 });
    const both: Float32Array = mix([a, b]);
    const alone: Float32Array = mix([a]);
    const other: Float32Array = mix([b]);
    // Spans and fades are disjoint, so each sample holds one bed's value added to 0.
    for (let at: number = 0; at < both.length; ++at) assert.equal(both[at], alone[at]! + other[at]!);
  });

  test("a different seed realizes a different bed", (): void => {
    assert.notDeepEqual(mix([bed({ seed: 2 })]), mix([bed({ seed: 1 })]));
  });

  test("refuses, naming the bed, an overlap, a repeated id or an interval outside the film", (): void => {
    for (const beds of [
      [bed({ endFrame: 6 }), bed({ id: "b", startFrame: 5, endFrame: 9 })],
      [bed({ endFrame: 6 }), bed({ startFrame: 6, endFrame: 9 })],
      [bed({ startFrame: 4, endFrame: 4 })],
      [bed({ startFrame: 6, endFrame: FRAMES + 1 })],
    ])
      assert.throws((): void => mixProductionRoomTone(new Float32Array(RATE), plan(beds)), /Room tone "[ab]"/);
  });
});
