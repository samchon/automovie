import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmPresentation } from "../../services/AutoMovieFilmPresentation";
import { identifyCut } from "./identifyCut";
import { prepareCutIdentification } from "./prepareCutIdentification";

describe("the place of a request in a published film", (): void => {
  /** One frame of the 24000/1001 grid, in seconds. */
  const frame: number = 1001 / 24_000;
  const bytes: string = "f".repeat(64);
  const video = {
    success: true as const,
    index: 0,
    continuous: true,
    start: { ticks: 0, timeBase: [1, 24_000] as const },
    end: { ticks: 6006, timeBase: [1, 24_000] as const },
    observations: [],
  };
  const audit: AutoMovieFilmPresentation.IAudit = {
    source: { sha256: bytes },
    expected: { frameCount: 6, frameRate: [24_000, 1001] },
    streams: { video },
  };

  /** One entry that plays `shotId` from the first frame up to the end. */
  function row(shotId: string, first: number, end: number) {
    return {
      type: "play",
      entryId: `play-${first}`,
      start: first * frame,
      end: end * frame,
      activeStart: first * frame,
      activeEnd: end * frame,
      liveFrames: [first, end],
      play: { shotId } as object | null,
    };
  }
  const cut = [row("repeat", 0, 2), row("middle", 2, 4), row("repeat", 4, 6)] as const;

  function place(
    from: number,
    to: number | null = null,
    change: Partial<AutoMovieFilmPresentation.IPlaceProps> = {},
  ): AutoMovieFilmPresentation.IPlacement {
    const placed = AutoMovieFilmPresentation.place({
      audit,
      sha256: bytes,
      cut,
      requested: { from, to },
      ...change,
    });
    assert.ok(placed.success);
    return placed.value;
  }

  /** First frame, end frame and the entry or the reason for none. */
  function summary(
    { observed, cut: owner }: AutoMovieFilmPresentation.IPlacement,
  ): readonly unknown[] {
    return [observed?.firstFrame, observed?.endFrame, owner.success ? owner.entry : owner.type];
  }

  test("gives the frame of a second with its ticks, its start and its entry", (): void => {
    // 0.18 s falls in frame 4, which starts at 4004 ticks of 1/24000.
    assert.deepEqual(place(0.18), {
      observed: {
        firstFrame: 4,
        endFrame: 5,
        frameCount: 6,
        start: { ticks: 4004, timeBase: [1, 24_000] },
        end: { ticks: 5005, timeBase: [1, 24_000] },
      },
      second: 4004 / 24_000,
      cut: { success: true, entry: 2, shot: "repeat" },
    });
    assert.deepEqual(summary(place(0)), [0, 1, 0]);
    assert.deepEqual(summary(place(4004 / 24_000)), [4, 5, 2]);
  });

  test("takes in every frame that an interval touches", (): void => {
    assert.deepEqual(summary(place(0.22, 0.24)), [5, 6, 2]);
    assert.deepEqual(summary(place(2002 / 24_000, 4004 / 24_000)), [2, 4, 1]);
    assert.deepEqual(summary(place(0, 6006 / 24_000)), [0, 6, "ambiguous"]);
  });

  test("refuses a request outside the film, negative starts, inverted intervals and non-finite bounds", (): void => {
    const end: number = 6006 / 24_000;
    const outside: string = `Review position lies outside the published film's 0–${end} s`;
    for (const [requested, told] of [
      [{ from: end, to: null }, outside],
      [{ from: 0.1, to: end + 0.001 }, outside],
      [{ from: -0.01, to: null }, outside],
      [{ from: Number.NaN, to: null }, outside],
      [{ from: 0, to: Number.NaN }, outside],
      [{ from: 0.1, to: 0.1 }, "Review interval ends at 0.1 s, not after its start at 0.1 s"],
      [{ from: 0.12, to: 0.08 }, "Review interval ends at 0.08 s, not after its start at 0.12 s"],
    ] as const) {
      const refused = AutoMovieFilmPresentation.place({ audit, sha256: bytes, cut, requested });
      assert.ok(!refused.success);
      assert.deepEqual(
        refused.errors.map(({ kind, reason, value }) => [kind, reason, value]),
        [["presentation", told, requested]],
      );
    }
    // Digest mismatch drops observation; restoring the audited digest restores the original cut.
    const changed = place(0.18, null, { sha256: "0".repeat(64) });
    assert.equal(changed.observed, null);
    assert.equal(changed.cut.success, false);
    const restored = place(0.18, null, { sha256: bytes });
    assert.deepEqual(restored.cut, { success: true, entry: 2, shot: "repeat" });
  });

  test("proves no frame without a continuous grid of the same bytes", (): void => {
    for (const change of [
      { audit: null },
      { sha256: "0".repeat(64) },
      ...[
        { success: false as const, type: "missing" as const },
        { ...video, continuous: false },
        { ...video, start: { ...video.start, ticks: 1 } },
        { ...video, end: { ...video.end, ticks: 6005 } },
        { ...video, end: { ticks: 6006, timeBase: [1, 48_000] as const } },
      ].map((stream) => ({ audit: { ...audit, streams: { video: stream } } })),
      { audit: { ...audit, expected: { ...audit.expected, frameCount: 5 } } },
      { audit: { ...audit, expected: { ...audit.expected, frameCount: 0 } } },
    ])
      assert.deepEqual(place(9, null, change), {
        observed: null,
        second: 9,
        cut: { success: false, type: "unavailable", reason: "No verified cut for this review window" },
      });
  });

  test("names no entry over an edit or a transition", (): void => {
    const crossing: AutoMovieFilmPresentation.IPlacement["cut"] = {
      success: false,
      type: "ambiguous",
      reason: "The marked window crosses an edit or transition",
    };
    assert.deepEqual(place(0.06, 0.1).cut, crossing);
    // The outgoing entry stays active into frame 5, so that frame shows both.
    const blended = [
      cut[0],
      { ...cut[1], activeEnd: 5.5 * frame },
      { ...cut[2], activeStart: 3.5 * frame },
    ];
    assert.deepEqual(place(0.22, 0.24, { cut: blended }).cut, crossing);
    const gap = [cut[0], { ...cut[1], type: "gap", play: null }, cut[2]];
    assert.deepEqual(place(0.1, null, { cut: gap }).cut, crossing);
    assert.deepEqual(summary(place(0.18, null, { cut: gap })), [4, 5, 2]);
  });

  test("identifies nothing by a cut that is absent, damaged or short of the film", (): void => {
    const [opening, middle, closing] = cut;
    for (const [reason, broken] of [
      ["No verified cut for this review window", undefined],
      ["No verified cut for this review window", []],
      ["The published cut does not cover the decoded frames", [opening, middle]],
      ...[
        null,
        { ...middle, entryId: " " },
        { ...middle, start: "0" },
        { ...middle, activeStart: middle.end },
        { ...middle, activeEnd: middle.start },
        { ...middle, end: 0 },
        { ...middle, play: null },
        { ...middle, play: { shotId: "" } },
        { ...middle, type: "gap" },
        { ...middle, liveFrames: [3, 4] },
        { ...middle, liveFrames: [2, 1] },
        { ...middle, liveFrames: [2, 3.5] },
        { ...middle, liveFrames: [2] },
      ].map((entry): readonly [string, unknown] => [
        "The published cut is incomplete",
        [opening, entry, closing],
      ]),
    ] as readonly (readonly [string, unknown])[])
      assert.deepEqual(place(0, null, { cut: broken }).cut, { success: false, type: "unavailable", reason });
  });

  for (const count of [100, 200])
  test(`prepareCutIdentification validates ${count} entries once and visits only adjacent windows`, (): void => {
    let visits: number = 0;
    let entryIdReads: number = 0;
    const entries = Array.from({ length: count }, (_, i) => {
      const first: number = i * 2;
      const end: number = first + 2;
      return {
        type: "play",
        get entryId(): string {
          ++entryIdReads;
          return `play-${i}`;
        },
        start: first * frame,
        end: end * frame,
        activeStart: first * frame,
        activeEnd: end * frame,
        get liveFrames(): readonly [number, number] {
          ++visits;
          return [first, end];
        },
        play: { shotId: `shot-${i}` },
      };
    });
    const grid = {
      frameCount: 2 * count,
      ticksPerFrame: 1001,
      timeBase: [1, 24_000] as const,
    };
    const resolve = prepareCutIdentification(entries, grid);
    assert.ok(entryIdReads <= count);
    const validated: number = entryIdReads;
    visits = 0;

    for (let i: number = 0; i < count; ++i) {
      const obs: AutoMovieFilmPresentation.IObserved = {
        firstFrame: i * 2,
        endFrame: i * 2 + 1,
        frameCount: 2 * count,
        start: { ticks: i * 2 * 1001, timeBase: [1, 24_000] },
        end: { ticks: (i * 2 + 1) * 1001, timeBase: [1, 24_000] },
      };
      assert.deepEqual(resolve(obs), { success: true, entry: i, shot: `shot-${i}` });
    }
    assert.equal(entryIdReads, validated);
    // An isolated one-frame window can visit its entry and the next boundary.
    assert.ok(visits <= 2 * count, `${count} queries visited ${visits} entries`);

    // Positive control: a window spanning two entries is ambiguous and matches identifyCut.
    const crossing: AutoMovieFilmPresentation.IObserved = {
      firstFrame: 1,
      endFrame: 3,
      frameCount: 2 * count,
      start: { ticks: 1001, timeBase: [1, 24_000] },
      end: { ticks: 3003, timeBase: [1, 24_000] },
    };
    assert.deepEqual(resolve(crossing), identifyCut(entries, grid, crossing));
    assert.equal(resolve(crossing).success, false);
  });
});
