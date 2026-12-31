import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieScore } from "@automovie/interface";

import type { IKeyedScoreReading } from "./IKeyedScoreReading";
import type { IScoreDraft } from "./IScoreDraft";
import { playGraceNotes } from "./playGraceNotes";
import { playScoreNotes } from "./playScoreNotes";
import { restateScore } from "./restateScore";

/** One written note of a height at an onset, which lasts two ticks. */
function note(pitch: number, onset: number, seconds: IAutoMovieScore.INote["seconds"]): IAutoMovieScore.INote {
  return {
    track: 0, channel: 0, pitch, velocity: 64, onset, duration: 2, voice: null, staff: null,
    display: null, instrument: null, grace: null, cue: false, marks: [], seconds,
  };
}

describe("restateScore", (): void => {
  test("skips the pace lookup for explicit grace timing and omitted policy", (): void => {
    const drafts: IScoreDraft[] = [
      { ...note(60, 0, null), grace: { "steal-time-following": "25" } },
      { ...note(60, 0, null) },
    ];
    let reads: number = 0;
    const reasons: string[] = [];
    const placed: IScoreDraft[] = playGraceNotes(drafts, 960, () => {
      ++reads;
      return 0.5;
    }, (_, reason) => { reasons.push(reason); });
    assert.deepEqual(reasons, []);
    assert.deepEqual(placed.map(({ onset, duration }) => [onset, duration]), [
      [0, 0.5], [0.5, 1.5],
    ]);
    assert.equal(reads, 0);

    // Without a caller policy, an unstated grace note skips pace lookups, leaves host intact, and emits a diagnostic.
    const unstated: IScoreDraft[] = [
      { ...note(60, 0, null), grace: { slash: "yes" }, duration: 0 },
      { ...note(62, 0, null), duration: 4 },
    ];
    const unstatedReasons: string[] = [];
    const kept: IScoreDraft[] = playGraceNotes(unstated, 960, () => {
      ++reads;
      return 0.5;
    }, (_, reason) => { unstatedReasons.push(reason); });
    assert.equal(reads, 0);
    assert.equal(unstatedReasons.length, 1);
    assert.deepEqual(kept.map(({ pitch, onset, duration }) => [pitch, onset, duration]), [[62, 0, 4]]);
  });

  test("refuses unavailable explicit steal attributes without invoking policy, preserves mixed-run diagnostics in order, and avoids lay() overflow at MAX_VALUE", (): void => {
    // 1. Explicit unavailable steal-time-previous (no preceding note at onset 0) and
    //    unavailable steal-time-following (no following note at onset 10) must NOT invoke caller policy.
    let policyCalls: number = 0;
    let paceCalls: number = 0;
    const explicitRefusals: IScoreDraft[] = [
      { ...note(60, 0, null), grace: { "steal-time-previous": "25" }, duration: 0 },
      { ...note(62, 0, null), duration: 10 },
      { ...note(64, 10, null), grace: { "steal-time-following": "25" }, duration: 0 },
      { ...note(65, 10, null), grace: { "make-time": "0" }, duration: 0 },
    ];
    const refusalReasons: string[] = [];
    const keptRefusals: IScoreDraft[] = playGraceNotes(
      explicitRefusals,
      100,
      () => {
        ++paceCalls;
        return 1;
      },
      (_, reason) => {
        refusalReasons.push(reason);
      },
      () => {
        ++policyCalls;
        return { placement: "on", duration: 5, reason: "must never run" };
      },
    );
    assert.equal(policyCalls, 0);
    assert.equal(paceCalls, 0);
    assert.deepEqual(
      keptRefusals.map(({ pitch, onset, duration }) => [pitch, onset, duration]),
      [[62, 0, 10]],
    );
    assert.equal(refusalReasons.length, 3);
    assert.match(refusalReasons[0]!, /steal-time-previous.*none ends at this onset/u);
    assert.match(refusalReasons[1]!, /steal-time-following.*none starts at this onset/u);
    assert.match(refusalReasons[2]!, /make-time must be a positive finite number/u);

    // 2. Mixed run at one onset preserves EVERY diagnostic in exact source order (no overwriting `open`),
    //    and invokes caller policy ONLY for the absent-intent step.
    let mixedPolicyCalls: number = 0;
    const mixedRun: IScoreDraft[] = [
      { ...note(60, 0, null), grace: { "make-time": "10" }, duration: 0 },
      { ...note(61, 0, null), grace: { "steal-time-previous": "25" }, duration: 0 },
      { ...note(62, 0, null), grace: {}, duration: 0 },
      { ...note(64, 0, null), duration: 100 },
    ];
    const mixedReasons: string[] = [];
    const keptMixed: IScoreDraft[] = playGraceNotes(
      mixedRun,
      100,
      () => 1,
      (_, reason) => {
        mixedReasons.push(reason);
      },
      () => {
        ++mixedPolicyCalls;
        return { placement: "on", duration: 20, reason: "absent-intent policy applied" };
      },
    );
    assert.equal(mixedPolicyCalls, 1);
    assert.deepEqual(
      keptMixed.map(({ pitch, onset, duration }) => [pitch, onset, duration]),
      [
        [60, 0, 10],
        [62, 10, 20],
        [64, 30, 70],
      ],
    );
    assert.equal(mixedReasons.length, 3);
    assert.match(mixedReasons[0]!, /takes that time from the note after it/u);
    assert.match(mixedReasons[1]!, /steal-time-previous.*none ends at this onset/u);
    assert.equal(mixedReasons[2], "absent-intent policy applied");

    // 3. Synthetic nonmusical arithmetic overflow guard in lay():
    //    single step MAX_VALUE with 100 available ticks -> exact 100 (never Infinity/NaN).
    const singleMax: IScoreDraft[] = [
      { ...note(60, 0, null), grace: { "make-time": String(Number.MAX_VALUE) }, duration: 0 },
      { ...note(64, 0, null), duration: 100 },
    ];
    const laidSingle: IScoreDraft[] = playGraceNotes(singleMax, 100, () => 1, () => {});
    assert.deepEqual(
      laidSingle.map(({ pitch, onset, duration }) => [pitch, onset, duration]),
      [
        [60, 0, 100],
        [64, 100, 0],
      ],
    );

    // Two equal MAX_VALUE steps with 100 available ticks -> exact [50, 50] (no sum overflow to Infinity -> 0).
    const twoEqualMax: IScoreDraft[] = [
      { ...note(60, 100, null), grace: {}, duration: 0 },
      { ...note(61, 100, null), grace: {}, duration: 0 },
      { ...note(64, 0, null), duration: 100 },
    ];
    const laidEqual: IScoreDraft[] = playGraceNotes(
      twoEqualMax,
      100,
      () => 1,
      () => {},
      () => ({ placement: "before", duration: Number.MAX_VALUE }),
    );
    assert.deepEqual(
      laidEqual.map(({ pitch, onset, duration }) => [pitch, onset, duration]),
      [
        [60, 0, 50],
        [61, 50, 50],
        [64, 0, 0],
      ],
    );

    // Two unequal MAX_VALUE steps (ratio 4:1) with 100 available ticks -> exact [80, 20].
    let stepIndex: number = 0;
    const twoRatioMax: IScoreDraft[] = [
      { ...note(60, 0, null), grace: {}, duration: 0 },
      { ...note(61, 0, null), grace: {}, duration: 0 },
      { ...note(64, 0, null), duration: 100 },
    ];
    const laidRatio: IScoreDraft[] = playGraceNotes(
      twoRatioMax,
      100,
      () => 1,
      () => {},
      () => ({
        placement: "on",
        duration: stepIndex++ === 0 ? Number.MAX_VALUE : Number.MAX_VALUE / 4,
      }),
    );
    assert.deepEqual(
      laidRatio.map(({ pitch, onset, duration }) => [pitch, onset, duration]),
      [
        [60, 0, 80],
        [61, 80, 20],
        [64, 100, 0],
      ],
    );
  });

  test("guards terminal own=0 overflow across scaling and tempo math while preserving representable steps and A,B,A cross-voice diagnostic order", (): void => {
    // 1. Terminal own=0 with ticks=4 (scale=240): MAX_VALUE would overflow nearest(tick * 240) and
    //    restateScore Math.round(duration * 240). The representable step (duration 2) survives while
    //    the overflowing step is refused cleanly with zero Infinity/NaN outputs.
    const terminalScaled: IKeyedScoreReading = restateScore({
      format: "musicxml",
      clock: { type: "quarter", ticks: 4 },
      tempos: [{ tick: 0, secondsPerQuarter: 1, second: 0 }],
      meters: [],
      bars: [],
      played: [],
      beats: [],
      notes: [
        { ...note(60, 0, null), grace: { "make-time": "2" }, duration: 0 },
        { ...note(61, 0, null), grace: { "make-time": String(Number.MAX_VALUE) }, duration: 0 },
      ],
      unsupported: [],
    });
    assert.equal(terminalScaled.division, 960);
    assert.deepEqual(
      terminalScaled.notes.map(({ pitch, onset, duration, seconds }) => [pitch, onset, duration, seconds]),
      [[60, 0, 480, { start: 0, end: 0.5 }]],
    );
    assert.equal(terminalScaled.unsupported.length, 2);
    assert.match(terminalScaled.unsupported[0]!.reason, /takes that time from the note after it/u);
    assert.match(terminalScaled.unsupported[1]!.reason, /exceeds representable tick range/u);

    // 2. Terminal own=0 with ticks=960 (scale=1) and two policy-following steps of 1e308:
    //    first step (end=1e308, finite seconds) is preserved; second step (1e308+1e308=Infinity) is refused.
    const terminalMulti: IKeyedScoreReading = restateScore(
      {
        format: "musicxml",
        clock: { type: "quarter", ticks: 960 },
        tempos: [{ tick: 0, secondsPerQuarter: 1, second: 0 }],
        meters: [],
        bars: [],
        played: [],
        beats: [],
        notes: [
          { ...note(60, 0, null), grace: {}, duration: 0 },
          { ...note(61, 0, null), grace: {}, duration: 0 },
        ],
        unsupported: [],
      },
      {
        graceTiming: () => ({
          placement: "on",
          duration: 1e308,
          reason: "synthetic large terminal policy",
        }),
      },
    );
    assert.equal(terminalMulti.notes.length, 1);
    assert.equal(terminalMulti.notes[0]!.pitch, 60);
    assert.equal(terminalMulti.notes[0]!.onset, 0);
    assert.equal(terminalMulti.notes[0]!.duration, 1e308);
    assert.ok(terminalMulti.notes[0]!.seconds !== null && terminalMulti.notes[0]!.seconds.end < Infinity);
    assert.equal(terminalMulti.unsupported.length, 2);
    assert.equal(terminalMulti.unsupported[0]!.reason, "synthetic large terminal policy");
    assert.match(terminalMulti.unsupported[1]!.reason, /exceeds representable tick range/u);

    // 3. Terminal own=0 where seconds(endTick) overflows (secondsPerQuarter > ticks): refused cleanly.
    const tempoOverflow: IKeyedScoreReading = restateScore(
      {
        format: "musicxml",
        clock: { type: "quarter", ticks: 960 },
        tempos: [{ tick: 0, secondsPerQuarter: 2000, second: 0 }],
        meters: [],
        bars: [],
        played: [],
        beats: [],
        notes: [{ ...note(60, 0, null), grace: { "make-time": String(Number.MAX_VALUE) }, duration: 0 }],
        unsupported: [],
      },
    );
    assert.deepEqual(tempoOverflow.notes, []);
    assert.equal(tempoOverflow.unsupported.length, 1);
    assert.match(tempoOverflow.unsupported[0]!.reason, /exceeds representable tick range/u);

    // 4. Same-tick interleaved A, B, A diagnostics across voices preserve exact [A, B, A] source order
    //    (not [A, A, B] from grouped voice iteration).
    const interleaved: IKeyedScoreReading = restateScore({
      format: "musicxml",
      clock: { type: "quarter", ticks: 4 },
      tempos: [{ tick: 0, secondsPerQuarter: 1, second: 0 }],
      meters: [],
      bars: [],
      played: [],
      beats: [],
      notes: [
        { ...note(60, 0, null), voice: "1", grace: { "make-time": "1" }, duration: 0 },
        { ...note(62, 0, null), voice: "2", grace: { "steal-time-previous": "25" }, duration: 0 },
        { ...note(64, 0, null), voice: "1", grace: {}, duration: 0 },
        { ...note(67, 0, null), voice: "1", duration: 4 },
      ],
      unsupported: [],
    });
    assert.equal(interleaved.unsupported.length, 3);
    assert.match(interleaved.unsupported[0]!.reason, /takes that time from the note after it/u);
    assert.match(interleaved.unsupported[1]!.reason, /steal-time-previous.*none ends at this onset/u);
    assert.match(interleaved.unsupported[2]!.reason, /states no time for a grace note/u);
  });

  test("shares one tempo map across N=8 and 2N=16 caller-timed grace runs at synthetic tempo changes", (): void => {
    for (const count of [8, 16]) {
      const reads: number[] = Array<number>(count).fill(0);
      const score: IAutoMovieScore = {
        format: "midi", clock: { type: "quarter", ticks: 960 },
        tempos: reads.map((_, i) => ({
          get tick(): number {
            ++reads[i]!;
            return 960 * i;
          },
          secondsPerQuarter: i % 2 === 0 ? 0.5 : 1,
          second: Math.floor(i / 2) * 1.5 + (i % 2) * 0.5,
        })),
        notes: reads.flatMap((_, i): IAutoMovieScore.INote[] => [
          { ...note(60, 960 * i, null), grace: { slash: "yes" }, duration: 0 },
          { ...note(60, 960 * i, null), duration: 960 },
        ]),
        meters: [], bars: [], played: [], beats: [], unsupported: [],
      };
      const findings: IAutoMovieScore["unsupported"][number][] = [];
      // Synthetic nonmusical caller policy: fixed 0.1 s step placed before onset when space exists, else on onset.
      const played = playScoreNotes(score, findings, (ctx) => ({
        placement: ctx.freeBefore > 0 ? "before" : "on",
        duration: (0.1 / (ctx.secondsPerQuarter ?? 1)) * ctx.ticks,
        reason: "synthetic caller timing policy",
      }));
      assert.equal(played.scale, 1);
      assert.equal(played.notes.length, 2 * count);
      assert.deepEqual(findings.map(({ kind, tick }) => [kind, tick]),
        reads.map((_, i) => ["graceNote", i * 960]));
      for (const [i, seen] of reads.entries()) {
        const grace = played.notes[2 * i]!;
        assert.equal(grace.duration, i % 2 === 0 ? 192 : 96);
        assert.equal(grace.onset, i === 0 ? 0 : i * 960 - grace.duration);
        assert.ok(seen <= 1, `${seen} reads at tempo ${i}`);
      }
    }
  });

  test("measures free time against ends that earlier grace runs have shortened", (): void => {
    const free: number[] = [];
    const placed: IScoreDraft[] = playGraceNotes(
      [
        { ...note(60, 0, null), duration: 10 },
        { ...note(61, 12, null), grace: {}, duration: 0 },
        { ...note(62, 14, null), duration: 6 },
        // Takes half of the note that ends at its onset.
        { ...note(63, 20, null), grace: { "steal-time-previous": "50" }, duration: 0 },
        { ...note(64, 22, null), grace: {}, duration: 0 },
      ],
      960,
      () => 1,
      () => {},
      ({ freeBefore }) => {
        free.push(freeBefore);
        return { placement: "before", duration: 1 };
      },
    );
    // From 10 to onset 12, then from 17, where the note ending at 20 now ends.
    assert.deepEqual(free, [2, 5]);
    assert.deepEqual(
      placed.map(({ pitch, onset, duration }) => [pitch, onset, duration]),
      [
        [60, 0, 10],
        [61, 11, 1],
        [62, 14, 3],
        [63, 17, 3],
        [64, 21, 1],
      ],
    );
  });

  test("restates ticks of a time code on quarter notes of one second without rounding", (): void => {
    // Three ticks in 1001/1000 seconds. Tick 6 falls on 2.002 s.
    const score: IKeyedScoreReading = restateScore({
      format: "midi",
      clock: { type: "second", numerator: 3000, denominator: 1001 },
      tempos: [{ tick: 3, secondsPerQuarter: 0.5, second: 1.001 }],
      meters: [{ tick: 3, numerator: 2, denominator: 4, groups: null, ambiguous: false }],
      bars: [{ tick: 3, length: 5, name: null }],
      played: [{ bar: 0, pass: 1, second: 0 }],
      beats: [{ tick: 3, second: 1.001, bar: 0, beat: 1 }],
      notes: [note(60, 6, { start: 2.002, end: 2.67 })],
      unsupported: [{ kind: "meter", track: null, tick: 3, reason: "rounded" }],
    });
    assert.equal(score.division, 3000);
    assert.deepEqual(score.tempos, [{ tick: 0, secondsPerQuarter: 1, second: 0 }]);
    assert.deepEqual([score.notes[0]!.onset, score.notes[0]!.duration], [6006, 2002]);
    assert.equal(score.meters[0]!.tick, 3003);
    assert.equal(score.beats[0]!.tick, 3003);
    assert.equal(score.unsupported[0]!.tick, 3003);
    assert.deepEqual(score.findings!.map(({ path }): string => path), ["clock"]);
  });

  test("leaves out a height past the MIDI keys and keeps the findings of the file", (): void => {
    const score: IKeyedScoreReading = restateScore({
      format: "musicxml",
      clock: { type: "quarter", ticks: 1 },
      tempos: [], meters: [], bars: [], played: [], beats: [],
      notes: [note(-1, 0, null), note(0, 1, null), note(127, 2, null), note(128, 3, null)],
      unsupported: [],
      findings: [{ path: "part[0]", reason: "Read otherwise." }],
    });
    assert.deepEqual(score.notes.map(({ pitch }): number => pitch), [0, 127]);
    assert.deepEqual(score.findings!.map(({ path }): string => path), ["part[0]", "part[0]", "part[0]"]);
  });
});
