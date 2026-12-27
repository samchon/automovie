import { nclose } from "@automovie/config";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieSoundPlace, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { distanceGain } from "../sound-propagation/distanceGain";
import type { ISoundStage } from "./ISoundStage";
import { STEREO_STAGE } from "./STEREO_STAGE";
import { preparePlacedGains } from "./preparePlacedGains";
import { prepareSoundStage } from "./prepareSoundStage";

const FRAME: number = 2000;
const LEFT: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
const RIGHT: IAutoMovieVector3 = { x: 3, y: 0, z: 0 };

/** Independent unoptimized reference matching original per-frame double evaluation. */
function referencePlacedGains(
  stage: ISoundStage,
  place: IAutoMovieSoundPlace,
  startFrame: number,
  sampleAtFrame: (frame: number) => number,
  samples: readonly number[],
): number[][] {
  const { keys, referenceMeters } = place;
  const origin: number = sampleAtFrame(startFrame);
  function evalPos(pos: IAutoMovieVector3): Float64Array {
    const out: Float64Array = new Float64Array(stage.channels);
    const m: number = AutoMovieGeometryVector3.length(pos);
    stage.place(m > 0 ? AutoMovieGeometryVector3.scale(pos, 1 / m) : pos, out);
    const level: number = Math.SQRT2 * (referenceMeters === undefined ? 1 : distanceGain(m, referenceMeters));
    for (let c: number = 0; c < out.length; ++c) out[c] = out[c]! * level;
    return out;
  }
  return samples.map((at: number): number[] => {
    let frame: number = startFrame - 1;
    let start: number = 0;
    let end: number = 0;
    while (at >= end) {
      start = end;
      end = sampleAtFrame(++frame + 1) - origin;
    }
    let next: number = 0;
    while (next < keys.length && keys[next]!.frame <= frame) ++next;
    const before = keys[Math.max(0, next - 1)]!;
    const after = keys[next];
    const moving: boolean = next > 0 && after !== undefined && !after.cut;
    const step: IAutoMovieVector3 = moving
      ? AutoMovieGeometryVector3.scale(
          AutoMovieGeometryVector3.subtract(after!.position, before.position),
          1 / (after!.frame - before.frame),
        )
      : { x: 0, y: 0, z: 0 };
    const from = evalPos(
      AutoMovieGeometryVector3.add(
        before.position,
        AutoMovieGeometryVector3.scale(step, moving ? frame - before.frame : 0),
      ),
    );
    const to = evalPos(
      AutoMovieGeometryVector3.add(
        before.position,
        AutoMovieGeometryVector3.scale(step, moving ? frame + 1 - before.frame : 0),
      ),
    );
    const share: number = (at - start) / (end - start);
    return Array.from({ length: stage.channels }, (_, c): number => from[c]! + (to[c]! - from[c]!) * share);
  });
}

function countedStage(base: ISoundStage): { readonly stage: ISoundStage; calls: () => number } {
  let count: number = 0;
  return {
    stage: {
      channels: base.channels,
      speakers: base.speakers,
      everywhere: base.everywhere,
      place(direction: IAutoMovieVector3, gains: Float64Array): void {
        ++count;
        base.place(direction, gains);
      },
    },
    calls: (): number => count,
  };
}

/** The two gains at the given samples of a sound that starts at frame 5. */
function heard(place: IAutoMovieSoundPlace | undefined, samples: readonly number[]): number[][] {
  const gainsAt: ReturnType<typeof preparePlacedGains> =
    preparePlacedGains(STEREO_STAGE, place, 5, (frame: number): number => frame * FRAME);
  return samples.map((at: number): number[] => Array.from(gainsAt(at)));
}

function close(actual: number[][], expected: number[][]): void {
  assert.equal(actual.length, expected.length);
  for (const [row, gains] of expected.entries())
    for (const [channel, gain] of gains.entries()) assert.ok(nclose(actual[row]![channel]!, gain, 1e-9));
}

describe("preparePlacedGains", (): void => {
  test("puts a sound ahead as loud as one without a place, and one at a side in its loudspeaker", (): void => {
    close(heard(undefined, [0]), [[1, 1]]);
    close(heard({ keys: [{ frame: 90, position: { x: 0, y: 0, z: -4 } }] }, [0, 7000]), [[1, 1], [1, 1]]);
    close(heard({ keys: [{ frame: 0, position: RIGHT }] }, [0]), [[0, Math.SQRT2]]);
  });

  test("moves between two keys, holds outside them and jumps at a cut", (): void => {
    const from: IAutoMovieVector3 = { x: -1, y: 0, z: -1 };
    const to: IAutoMovieVector3 = { x: 1, y: 0, z: -1 };
    const [before, first, middle, last, after]: number[][] = heard(
      { keys: [{ frame: 6, position: from }, { frame: 8, position: to }] },
      [0, FRAME, 2 * FRAME, 3 * FRAME, 9 * FRAME]);
    close([before!, middle!, after!], [first!, [1, 1], last!]);
    // The two ends mirror each other.
    close([first!], [[last![1]!, last![0]!]]);
    close(
      heard({ keys: [{ frame: 0, position: LEFT }, { frame: 6, position: RIGHT, cut: true }] }, [0, FRAME - 1, FRAME]),
      [[Math.SQRT2, 0], [Math.SQRT2, 0], [0, Math.SQRT2]]);
  });

  test("lets a sound fall by half for each doubling beyond its reference distance", (): void => {
    function ahead(metres: number): number[][] {
      return heard({ referenceMeters: 2, keys: [{ frame: 0, position: { x: 0, y: 0, z: -metres } }] }, [0]);
    }
    close([...ahead(1), ...ahead(4), ...ahead(16)], [[1, 1], [0.5, 0.5], [0.125, 0.125]]);
  });

  test("evaluates stationary spans once, carries consecutive moving endpoints, and resets across cuts, key changes and skips with Object.is parity", (): void => {
    const clock = (frame: number): number => frame * FRAME;
    const surround: ISoundStage = prepareSoundStage({
      speakers: [
        { label: "L", azimuthDegrees: 30, elevationDegrees: 0 },
        { label: "R", azimuthDegrees: -30, elevationDegrees: 0 },
        { label: "C", azimuthDegrees: 0, elevationDegrees: 0 },
        { label: "LS", azimuthDegrees: 110, elevationDegrees: 0 },
        { label: "RS", azimuthDegrees: -110, elevationDegrees: 0 },
      ],
    });

    // 1. Stationary 10-frame span -> exactly 1 stage.place call (not 20).
    const statPlace: IAutoMovieSoundPlace = {
      referenceMeters: 2,
      keys: [{ frame: 0, position: { x: -1.5, y: 0.25, z: -3 } }],
    };
    const statCounted = countedStage(surround);
    const statSamples: number[] = Array.from({ length: 10 * 4 }, (_, i): number => i * (FRAME / 4));
    const statReader = preparePlacedGains(statCounted.stage, statPlace, 0, clock);
    const statActual: number[][] = statSamples.map((at: number): number[] => Array.from(statReader(at)));
    assert.equal(statCounted.calls(), 1);
    const statRef: number[][] = referencePlacedGains(surround, statPlace, 0, clock, statSamples);
    for (let i: number = 0; i < statRef.length; ++i)
      for (let c: number = 0; c < surround.channels; ++c)
        assert.ok(Object.is(statActual[i]![c], statRef[i]![c]), `stat[${i}][${c}]`);

    // 2. Moving 10 consecutive frames -> exactly 11 stage.place calls (2 + 9 carry-overs, not 20).
    const movePlace: IAutoMovieSoundPlace = {
      referenceMeters: 1.5,
      keys: [
        { frame: 0, position: { x: -2, y: 0, z: -2 } },
        { frame: 10, position: { x: 3, y: 1, z: -1 } },
      ],
    };
    const moveCounted = countedStage(surround);
    const moveSamples: number[] = Array.from({ length: 10 * 3 }, (_, i): number => Math.floor((i * FRAME) / 3));
    const moveReader = preparePlacedGains(moveCounted.stage, movePlace, 0, clock);
    const moveActual: number[][] = moveSamples.map((at: number): number[] => Array.from(moveReader(at)));
    assert.equal(moveCounted.calls(), 11);
    const moveRef: number[][] = referencePlacedGains(surround, movePlace, 0, clock, moveSamples);
    for (let i: number = 0; i < moveRef.length; ++i)
      for (let c: number = 0; c < surround.channels; ++c)
        assert.ok(Object.is(moveActual[i]![c], moveRef[i]![c]), `move[${i}][${c}]`);

    // 3. Positive control: cut increments on both sides and never carries across cut or key change.
    const cutPlace: IAutoMovieSoundPlace = {
      keys: [
        { frame: 0, position: { x: -2, y: 0, z: -1 } },
        { frame: 2, position: { x: 0, y: 0, z: -1 } },
        { frame: 4, position: { x: 2, y: 0, z: -1 }, cut: true },
        { frame: 6, position: { x: 2, y: 1, z: -2 } },
      ],
    };
    const cutCounted = countedStage(STEREO_STAGE);
    const cutReader = preparePlacedGains(cutCounted.stage, cutPlace, 0, clock);
    const cutSamples: number[] = [0, 500, FRAME, 2 * FRAME, 3 * FRAME, 4 * FRAME, 4 * FRAME + 500, 5 * FRAME, 6 * FRAME, 7 * FRAME];
    const cutActual: number[][] = [];
    // Frames 0..1 moving (3 calls); frames 2..3 stationary before cut (1 call -> 4);
    // frames 4..5 moving after cut (2 + 1 = 3 calls -> 7); frames 6..7 stationary (1 call -> 8).
    let beforeCutCalls: number = 0;
    for (const at of cutSamples) {
      cutActual.push(Array.from(cutReader(at)));
      if (at === 3 * FRAME) beforeCutCalls = cutCounted.calls();
    }
    assert.equal(beforeCutCalls, 4);
    assert.equal(cutCounted.calls(), 8);
    const cutRef: number[][] = referencePlacedGains(STEREO_STAGE, cutPlace, 0, clock, cutSamples);
    for (let i: number = 0; i < cutRef.length; ++i)
      for (let c: number = 0; c < 2; ++c)
        assert.ok(Object.is(cutActual[i]![c], cutRef[i]![c]), `cut[${i}][${c}]`);

    // 4. Positive control: non-consecutive frame skip does not carry across skipped frames.
    const skipCounted = countedStage(STEREO_STAGE);
    const skipReader = preparePlacedGains(skipCounted.stage, movePlace, 0, clock);
    const skipSamples: number[] = [0, 3 * FRAME, 7 * FRAME];
    const skipActual: number[][] = skipSamples.map((at: number): number[] => Array.from(skipReader(at)));
    assert.equal(skipCounted.calls(), 6);
    const skipRef: number[][] = referencePlacedGains(STEREO_STAGE, movePlace, 0, clock, skipSamples);
    for (let i: number = 0; i < skipRef.length; ++i)
      for (let c: number = 0; c < 2; ++c)
        assert.ok(Object.is(skipActual[i]![c], skipRef[i]![c]), `skip[${i}][${c}]`);
  });
});
