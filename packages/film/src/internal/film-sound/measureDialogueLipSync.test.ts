import type {
  IAutoMovieDialogueLipSync,
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieMixFilmSound,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmSound } from "../../sound/AutoMovieFilmSound";
import { correlateLipSyncLags } from "../lip-sync/correlateLipSyncLags";
import { measureLipSyncLag } from "../lip-sync/measureLipSyncLag";
import { standardizeSeries } from "../lip-sync/standardizeSeries";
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

  test("sparse lag correlation visits O(frames + lags * valid) positions and matches exhaustive search on every field", (): void => {
    const exhaustive = (
      channel: readonly (number | null)[],
      level: readonly number[],
      fps: number,
      windowSeconds: number,
      minimumCorrelation: number,
    ): ReturnType<typeof measureLipSyncLag> => {
      const length: number = channel.length;
      const reach: number = Math.min(
        length - 1,
        AutoMovieFilmSound.lipSyncWindowFrames(fps, windowSeconds),
      );
      const gaps: Uint8Array = new Uint8Array(length);
      const stdC: Float64Array | null = standardizeSeries(channel, gaps);
      const stdL: Float64Array | null = standardizeSeries(level);
      let unread: number = 0;
      for (let i: number = 0; i < length; ++i) unread += gaps[i]!;
      if (stdC === null || stdL === null)
        return {
          lagFrames: 0,
          lagMilliseconds: 0,
          correlation: 0,
          samples: 0,
          unread,
          constant: stdC !== null ? "level" : stdL !== null ? "channel" : "both",
          verdict: "inconclusive",
        };
      let best = { lag: 0, correlation: -Infinity, samples: 0 };
      for (let step: number = 0; step <= reach; ++step)
        for (const lag of step === 0 ? [0] : [-step, step]) {
          let sum: number = 0;
          let count: number = 0;
          for (let t: number = Math.max(0, -lag); t < Math.min(length, length - lag); ++t) {
            if (gaps[t]) continue;
            sum += stdC[t]! * stdL[t + lag]!;
            ++count;
          }
          const correlation: number = count === 0 ? -Infinity : sum / count;
          if (correlation > best.correlation) best = { lag, correlation, samples: count };
        }
      const ms: number = (best.lag * 1000) / fps;
      return {
        lagFrames: best.lag,
        lagMilliseconds: ms,
        correlation: best.correlation,
        samples: best.samples,
        unread,
        constant: null,
        verdict:
          best.correlation < minimumCorrelation
            ? "inconclusive"
            : ms >= -45 && ms <= 125
              ? "pass"
              : "fail",
      };
    };

    // Sparse series at N=256 and 2N=512 with 16 valid frames (including boundaries 0 and N-1):
    // sparse path scans gaps once (N reads) and visits <= (2*reach+1)*16 valid positions,
    // whereas an exhaustive dense loop visits > 10x more positions.
    for (const length of [256, 512]) {
      const validPositions: number[] = [
        0, 12, 13, 14, 48, 49, 50, 96, 97, 98, 160, 161, 162, 220, 221, length - 1,
      ];
      const validSet: ReadonlySet<number> = new Set(validPositions);
      const level: number[] = Array.from({ length }, (_, t): number =>
        Math.sin(t * 0.27) + 0.4 * Math.cos(t * 0.11),
      );
      const channel: (number | null)[] = Array.from({ length }, (_, t): number | null =>
        validSet.has(t) ? level[Math.min(length - 1, t + 3)]! : null,
      );
      const gaps: Uint8Array = new Uint8Array(length);
      const stdC: Float64Array = standardizeSeries(channel, gaps)!;
      const stdL: Float64Array = standardizeSeries(level)!;
      const unread: number = length - validPositions.length;
      const reach: number = 24;

      let gapReads: number = 0;
      let channelReads: number = 0;
      const trackedGaps = new Proxy(gaps, {
        get(target, prop): unknown {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++gapReads;
          const v = Reflect.get(target, prop, target);
          return typeof v === "function" ? v.bind(target) : v;
        },
      });
      const trackedChannel = new Proxy(stdC, {
        get(target, prop): unknown {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++channelReads;
          const v = Reflect.get(target, prop, target);
          return typeof v === "function" ? v.bind(target) : v;
        },
      });
      const sparseBest = correlateLipSyncLags(trackedChannel, stdL, trackedGaps, length, reach, unread);
      const denseVisitCount: number = (2 * reach + 1) * length - reach * (reach + 1);
      assert.equal(gapReads, length, `expected single gap scan ${length}, got ${gapReads}`);
      assert.ok(
        channelReads <= (2 * reach + 1) * validPositions.length,
        `expected <= ${(2 * reach + 1) * validPositions.length} channel visits, got ${channelReads}`,
      );
      assert.ok(gapReads + channelReads < denseVisitCount / 5);

      // Full field-by-field parity against exhaustive correlation (including fractional 30000/1001 fps).
      for (const fps of [24, 30_000 / 1001]) {
        const got = measureLipSyncLag({ channel, level, fps, windowSeconds: 1, minimumCorrelation: 0.3 });
        const ref = exhaustive(channel, level, fps, 1, 0.3);
        assert.deepEqual(got, ref);
        assert.ok(Object.is(got.correlation, ref.correlation));
        if (fps === 24) {
          assert.equal(sparseBest.lag, ref.lagFrames);
          assert.equal(sparseBest.samples, ref.samples);
          assert.ok(Object.is(sparseBest.correlation, ref.correlation));
        }
      }
    }

    // Equal-correlation tie breaks strictly in order 0, -1, +1, ... on sparse input.
    const tieLen: number = 64;
    const tieLevel: number[] = Array.from({ length: tieLen }, (_, t): number => (t % 2 === 0 ? 1 : -1));
    const tieChannel: (number | null)[] = Array.from({ length: tieLen }, (_, t): number | null =>
      t === 20 ? 1 : t === 21 ? -1 : t === 22 ? 1 : t === 23 ? -1 : null,
    );
    const tieGot = measureLipSyncLag({
      channel: tieChannel,
      level: tieLevel,
      fps: 24,
      windowSeconds: 0.25,
      minimumCorrelation: 0.3,
    });
    const tieRef = exhaustive(tieChannel, tieLevel, 24, 0.25, 0.3);
    assert.deepEqual(tieGot, tieRef);
    assert.equal(tieGot.lagFrames, 0);

    // Dense positive control keeps the contiguous loop and matches exhaustive correlation bit-for-bit.
    const denseLen: number = 64;
    const denseLevel: number[] = Array.from({ length: denseLen }, (_, t): number =>
      Math.sin(t * 0.31) + 0.2 * Math.cos(t * 0.7),
    );
    const denseChannel: (number | null)[] = denseLevel.map((_, t): number | null =>
      t % 10 === 0 ? null : denseLevel[Math.max(0, t - 2)]!,
    );
    const denseGaps: Uint8Array = new Uint8Array(denseLen);
    const denseStdC: Float64Array = standardizeSeries(denseChannel, denseGaps)!;
    const denseStdL: Float64Array = standardizeSeries(denseLevel)!;
    let denseGapReads: number = 0;
    const trackedDenseGaps = new Proxy(denseGaps, {
      get(target, prop): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++denseGapReads;
        const v = Reflect.get(target, prop, target);
        return typeof v === "function" ? v.bind(target) : v;
      },
    });
    let denseUnread: number = 0;
    for (let i: number = 0; i < denseLen; ++i) denseUnread += denseGaps[i]!;
    correlateLipSyncLags(denseStdC, denseStdL, trackedDenseGaps, denseLen, 6, denseUnread);
    assert.ok(denseGapReads > denseLen, `dense positive control must keep contiguous scan, got ${denseGapReads}`);
    const denseGot = measureLipSyncLag({
      channel: denseChannel,
      level: denseLevel,
      fps: 24,
      windowSeconds: 0.25,
      minimumCorrelation: 0.3,
    });
    assert.deepEqual(denseGot, exhaustive(denseChannel, denseLevel, 24, 0.25, 0.3));
  });

  test("indexes speaker bindings once, preserving authored order, timed windows and first-occurrence channels", (): void => {
    const shared = { speaker: "ann", actor: "a" } as const;
    const drawn = [[1, 0], [1, 0], [0, 0], [0, 0]];
    const single = measure([shared], drawn)[0]!;
    assert.deepEqual(measure([shared, shared], drawn), [single, single]);

    const timed = measure(
      [
        { speaker: "ann", actor: "a", startFrame: 0, endFrame: 1 },
        { speaker: "ann", actor: "b", startFrame: 1, endFrame: 2 },
        { speaker: "bob", actor: "c" },
      ],
      [[1, 0, 0], [0, 1, 0], [0, 0, 0], [0, 0, 0]],
    );
    assert.deepEqual(
      timed.map((result) => [result.actor, result.status]),
      [["a", "measured"], ["b", "measured"]],
    );
    // A binding whose window does not meet the line is absent from the result.
    assert.deepEqual(
      measure(
        [{ speaker: "ann", actor: "late", startFrame: 2, endFrame: 4 }],
        drawn,
      ),
      [{ line: "l", actor: null, status: "unmeasured", reason: "speaker-not-bound" }],
    );
  });

  test("reads speaker array elements once per speaker and skips index setup for empty lines", (): void => {
    const tracked = (bindings: readonly IAutoMovieDialogueSpeakerBinding[]) => {
      let elements = 0;
      let speakers = 0;
      const wrapped = bindings.map((binding) => {
        const copy = { ...binding };
        Object.defineProperty(copy, "speaker", {
          enumerable: true,
          get: (): string => {
            ++speakers;
            return binding.speaker;
          },
        });
        return copy;
      });
      const proxy = new Proxy(wrapped, {
        get: (target, prop): unknown => {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++elements;
          return Reflect.get(target, prop, target);
        },
      });
      return {
        speakers: proxy as IAutoMovieDialogueSpeakerBinding[],
        elements: (): number => elements,
        speakerReads: (): number => speakers,
      };
    };
    const empty = tracked([{ speaker: "ann", actor: "a" }]);
    assert.deepEqual(
      AutoMovieFilmSound.measureDialogueLipSync({
        lines: [],
        speakers: empty.speakers,
        plan: { fps: 24, sampleRate: 48_000, totalFrames: 1 },
        drawn: [],
      }),
      [],
    );
    assert.deepEqual([empty.elements(), empty.speakerReads()], [0, 0]);

    for (const count of [32, 64]) {
      const bindings: IAutoMovieDialogueSpeakerBinding[] = Array.from(
        { length: count },
        (_, i): IAutoMovieDialogueSpeakerBinding => ({
          speaker: `s${i}`,
          actor: `a${i}`,
        }),
      );
      const source = tracked(bindings);
      const samples = new Float32Array(0);
      const lines: IAutoMovieMixFilmSound.ILine[] = Array.from(
        { length: count },
        (_, i): IAutoMovieMixFilmSound.ILine => ({
          line: {
            id: `l${i}`,
            text: "hi",
            language: "en",
            speaker: `s${i}`,
            startFrame: 0,
            endFrame: 1,
          },
          receipt: createLineReceipt(`l${i}`, samples),
          samples,
        }),
      );
      const result = AutoMovieFilmSound.measureDialogueLipSync({
        lines,
        speakers: source.speakers,
        plan: { fps: 24, sampleRate: 48_000, totalFrames: 1 },
        drawn: [],
      });
      assert.deepEqual(
        result.map((entry) => [
          entry.line,
          entry.actor,
          entry.status,
          entry.status === "unmeasured" ? entry.reason : null,
        ]),
        Array.from({ length: count }, (_, i) => [
          `l${i}`,
          `a${i}`,
          "unmeasured",
          "voice-not-staged",
        ]),
      );
      // Index setup reads each speaker element and name exactly once and retains no duplicate scan.
      assert.equal(source.elements(), count);
      assert.equal(source.speakerReads(), count);

      // Real scanning control: filtering all speakers for every line exceeds the bound.
      let scanning = 0;
      let matched = 0;
      const raw = new Proxy([...bindings], {
        get: (target, prop): unknown => {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++scanning;
          return Reflect.get(target, prop, target);
        },
      });
      for (const line of lines)
        matched += raw.filter(
          (binding) => binding.speaker === line.line.speaker,
        ).length;
      assert.equal(matched, count);
      assert.ok(scanning > count, `scanning=${scanning} count=${count}`);
    }

    // Setup for one line reads each speaker once.
    const one = tracked([{ speaker: "ann", actor: "a" }]);
    const oneSample = new Float32Array(0);
    AutoMovieFilmSound.measureDialogueLipSync({
      lines: [{
        line: { id: "one", text: "hi", language: "en", speaker: "ann", startFrame: 0, endFrame: 1 },
        receipt: createLineReceipt("one", oneSample),
        samples: oneSample,
      }],
      speakers: one.speakers,
      plan: { fps: 24, sampleRate: 48_000, totalFrames: 1 },
      drawn: [],
    });
    assert.ok(one.elements() <= 1 && one.speakerReads() <= 1);
  });

  test("visits only the matching speaker bucket for disjoint timed windows", (): void => {
    let starts = 0;
    let ends = 0;
    let unrelated = 0;
    const windows: IAutoMovieDialogueSpeakerBinding[] = Array.from(
      { length: 64 },
      (_, i) => {
        const binding: IAutoMovieDialogueSpeakerBinding = {
          speaker: "ann",
          actor: `a${i}`,
        };
        Object.defineProperties(binding, {
          startFrame: {
            enumerable: true,
            get: (): number => {
              ++starts;
              return 2 * i;
            },
          },
          endFrame: {
            enumerable: true,
            get: (): number => {
              ++ends;
              return 2 * i + 1;
            },
          },
        });
        return binding;
      },
    );
    const others: IAutoMovieDialogueSpeakerBinding[] = Array.from(
      { length: 64 },
      (_, i) => {
        const binding: IAutoMovieDialogueSpeakerBinding = {
          speaker: `other${i}`,
          actor: `o${i}`,
        };
        Object.defineProperties(binding, {
          startFrame: {
            enumerable: true,
            get: (): number => {
              ++unrelated;
              return 0;
            },
          },
          endFrame: {
            enumerable: true,
            get: (): number => {
              ++unrelated;
              return 1;
            },
          },
        });
        return binding;
      },
    );
    const samples = new Float32Array(0);
    const lines: IAutoMovieMixFilmSound.ILine[] = Array.from(
      { length: 8 },
      (_, i): IAutoMovieMixFilmSound.ILine => ({
        line: {
          id: `l${i}`,
          text: "hi",
          language: "en",
          speaker: "ann",
          startFrame: 0,
          endFrame: 1,
        },
        receipt: createLineReceipt(`l${i}`, samples),
        samples,
      }),
    );
    const result = AutoMovieFilmSound.measureDialogueLipSync({
      lines,
      speakers: [...windows, ...others],
      plan: { fps: 24, sampleRate: 48_000, totalFrames: 1 },
      drawn: [],
    });
    assert.deepEqual(
      result,
      Array.from({ length: 8 }, (_, i) => ({
        line: `l${i}`,
        actor: "a0",
        status: "unmeasured",
        reason: "voice-not-staged",
      })),
    );
    assert.ok(starts <= 64 * 8, `starts=${starts}`);
    assert.ok(ends <= 64 * 8, `ends=${ends}`);
    assert.equal(unrelated, 0);
  });
});

test("reads the union of staged PCM windows once across a long gap", () => {
  const pcm = Float32Array.from({ length: 200 * 2000 }, (_, i) => Math.floor(i / 2000) % 2);
  const hits = new Uint32Array(200);
  const counted = new Proxy(pcm, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key)) {
        const frame = Math.floor(Number(key) / 2000);
        hits[frame] = hits[frame]! + 1;
      }
      return Reflect.get(target, key, target);
    },
  });
  const receipt = createLineReceipt("voice", pcm);
  const read = (samples: Float32Array) => AutoMovieFilmSound.measureDialogueLipSync({
    lines: [{ line: { id: "voice", language: "en", text: "voice", speaker: "a", startFrame: 0, endFrame: 200 }, receipt, samples }],
    speakers: [180, 10, 12].map((startFrame, i) => ({
      speaker: "a", actor: String(i), startFrame, endFrame: startFrame + 4,
    })),
    plan: { fps: 24, sampleRate: 48000, totalFrames: 200 },
    drawn: Array.from({ length: 200 }, (_, i) => [i % 2, i % 2, i % 2]),
  });
  const result = read(counted);
  assert.deepEqual(result, read(pcm));
  assert.deepEqual(result.map((r) => r.actor), ["0", "1", "2"]);
  for (let i = 0; i < hits.length; ++i)
    assert.equal(hits[i], (i >= 4 && i < 22) || (i >= 174 && i < 190) ? 2000 : 0);
});
