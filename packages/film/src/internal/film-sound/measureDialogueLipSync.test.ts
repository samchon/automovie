import type {
  IAutoMovieDialogueLipSync,
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieMixFilmSound,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmSound } from "../../sound/AutoMovieFilmSound";
import { createLineReceipt } from "../test/engine/audio/createLineReceipt";

/** Frame 0 silent, frame 1 full scale: 2,000 samples per frame at 24 fps. */
const SAMPLES: Float32Array = new Float32Array(4000).fill(0).fill(1, 2000);

const LINE: IAutoMovieMixFilmSound.ILine = {
  line: { id: "l", text: "hello", language: "en", speaker: "ann", startFrame: 0, endFrame: 2 },
  receipt: createLineReceipt("l", SAMPLES),
  samples: SAMPLES,
};

function measure(
  speakers: readonly IAutoMovieDialogueSpeakerBinding[],
  drawn: readonly (readonly (number | null)[] | undefined)[],
): IAutoMovieDialogueLipSync[] {
  return AutoMovieFilmSound.measureDialogueLipSync({
    lines: [LINE], speakers, plan: { fps: 24, sampleRate: 48_000, totalFrames: 4 }, drawn,
  });
}

describe("measureDialogueLipSync", (): void => {
  test("leaves a line whose speaker is bound to nobody unmeasured with no actor", (): void => {
    assert.deepEqual(measure([{ speaker: "bob", actor: "b" }], [[0], [1]]), [
      { line: "l", actor: null, status: "unmeasured", reason: "speaker-not-bound" },
    ]);
  });

  test("measures every actor of a shared line from its own place among the bindings", (): void => {
    const results: IAutoMovieDialogueLipSync[] = measure(
      [{ speaker: "bob", actor: "b" }, { speaker: "ann", actor: "a" }, { speaker: "ann", actor: "c" }],
      [[1, 0, null], [0, 1, null], undefined, [0, 0, 1]],
    );
    assert.deepEqual(
      results.map((result): unknown[] => [result.actor, result.status, result.status === "measured" ? result.lagFrames : result.reason]),
      [["a", "measured", 0], ["c", "unmeasured", "voice-not-staged"]],
    );
    // Frame 2 drew nothing.
    assert.ok(results[0]!.status === "measured" && results[0]!.unread === 1);
  });

  test("a body that is seen on one frame alone gives no lag, not a mouth that opens there", (): void => {
    const [result] = measure([{ speaker: "ann", actor: "a" }], [undefined, [1], [null], undefined]);
    assert.ok(result?.status === "measured");
    assert.deepEqual([result.verdict, result.constant, result.unread], ["inconclusive", "channel", 3]);
  });

  test("skips reading dialogue PCM getter and elements when unbound or unstaged, preserves clock validation, and computes levels once when staged", (): void => {
    let getterHits: number = 0;
    let elementReads: number = 0;
    const trackedPcm = new Proxy(SAMPLES, {
      get(target, prop): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++elementReads;
        const v = Reflect.get(target, prop, target);
        return typeof v === "function" ? v.bind(target) : v;
      },
    });
    const lazyLine: IAutoMovieMixFilmSound.ILine = {
      line: LINE.line,
      receipt: LINE.receipt,
      get samples(): Float32Array {
        ++getterHits;
        return trackedPcm;
      },
    };
    // Unbound line: 0 getter reads and 0 element reads.
    assert.deepEqual(
      AutoMovieFilmSound.measureDialogueLipSync({
        lines: [lazyLine],
        speakers: [{ speaker: "bob", actor: "b" }],
        plan: { fps: 24, sampleRate: 48_000, totalFrames: 4 },
        drawn: [[1], [1], [1], [1]],
      }),
      [{ line: "l", actor: null, status: "unmeasured", reason: "speaker-not-bound" }],
    );
    assert.deepEqual([getterHits, elementReads], [0, 0]);

    // Bound but seen only on frame 3 (outside [0, 2)): unmeasured with 0 getter and 0 element reads.
    const unstaged = AutoMovieFilmSound.measureDialogueLipSync({
      lines: [lazyLine],
      speakers: [{ speaker: "ann", actor: "a" }, { speaker: "ann", actor: "b" }],
      plan: { fps: 24, sampleRate: 48_000, totalFrames: 4 },
      drawn: [[null, null], [null, null], [null, null], [1, 1]],
    });
    assert.deepEqual(unstaged, [
      { line: "l", actor: "a", status: "unmeasured", reason: "voice-not-staged" },
      { line: "l", actor: "b", status: "unmeasured", reason: "voice-not-staged" },
    ]);
    assert.deepEqual([getterHits, elementReads], [0, 0]);

    // Clock mismatch on a bound-but-unstaged line still rejects (preserving prepareSoundSampleClock validation).
    assert.throws(
      (): IAutoMovieDialogueLipSync[] =>
        AutoMovieFilmSound.measureDialogueLipSync({
          lines: [lazyLine],
          speakers: [{ speaker: "ann", actor: "a" }],
          plan: { fps: 24, frameRate: { numerator: 25, denominator: 1 }, sampleRate: 48_000, totalFrames: 4 },
          drawn: [[null], [null], [null], [null]],
        }),
    );
    assert.deepEqual([getterHits, elementReads], [0, 0]);

    // Positive control: two staged actors on one line read the getter once and PCM once, matching plain Float32Array.
    const drawn = [[0, 0], [1, 1], [0, 0], [0, 0]];
    const speakers = [{ speaker: "ann", actor: "a" }, { speaker: "ann", actor: "b" }];
    const staged = AutoMovieFilmSound.measureDialogueLipSync({
      lines: [lazyLine],
      speakers,
      plan: { fps: 24, sampleRate: 48_000, totalFrames: 4 },
      drawn,
    });
    assert.deepEqual([getterHits, elementReads], [1, SAMPLES.length]);
    assert.deepEqual(staged, measure(speakers, drawn));

    // Sparse staged binding on a long line reads only the bound frame window, not the entire line.
    const longSamples: Float32Array = new Float32Array(200 * 2_000).fill(0.5);
    let sparseReads: number = 0;
    const sparsePcm = new Proxy(longSamples, {
      get(target, prop): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++sparseReads;
        const v = Reflect.get(target, prop, target);
        return typeof v === "function" ? v.bind(target) : v;
      },
    });
    const longDrawn: (readonly (number | null)[] | undefined)[] = Array.from(
      { length: 200 },
      (_, f): readonly (number | null)[] => (f >= 10 && f < 14 ? [f % 2] : [null]),
    );
    const sparseRes = AutoMovieFilmSound.measureDialogueLipSync({
      lines: [{
        line: { id: "long", text: "long", language: "en", speaker: "ann", startFrame: 0, endFrame: 200 },
        receipt: createLineReceipt("long", longSamples),
        samples: sparsePcm,
      }],
      speakers: [{ speaker: "ann", actor: "a", startFrame: 10, endFrame: 14 }],
      plan: { fps: 24, sampleRate: 48_000, totalFrames: 200 },
      drawn: longDrawn,
    });
    assert.equal(sparseRes[0]?.status, "measured");
    // Only the [10-reach, 14+reach) frames are read (~16 frames = 32,000 samples vs 400,000 total).
    assert.ok(sparseReads > 0 && sparseReads < longSamples.length / 4, `sparseReads=${sparseReads}`);
  });
});
