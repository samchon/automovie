import { AutoMovieGeometryCaptureRecord } from "@automovie/geometry";
import type { IAutoMovieProductionCheckCapture } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";

describe("a capture check", () => {
  const still: IAutoMovieProductionCheckCapture = {
    id: "support",
    title: "Foot rests on its support",
    scope: "front view at zero seconds",
    kind: "capture",
    subject: "walk",
    record: "record.json",
    view: "front",
    pass: "beauty",
    occurrence: "shot/0",
    diagnostic: { check: "support", key: "foot" },
    at: { type: "second", second: 0 },
  };
  const interval: IAutoMovieProductionCheckCapture = {
    ...still,
    at: { type: "frames", fromFrame: 0, endFrame: 2 },
  };
  // Two frames per second: output frame 1 is drawn at half a second.
  const first = { filmTime: 0, outputFrame: 0 };
  const last = { filmTime: 0.5, outputFrame: 1 };
  const checked = {
    scope: "shot/0",
    first,
    last: first,
    samples: 1,
    coverage: { check: "support", key: "foot", success: true, required: true },
  };
  const one: string = "1".repeat(64);
  const two: string = "2".repeat(64);
  const digests: ReadonlyMap<string, string | null> = new Map([
    ["one.png", one],
    ["two.png", two],
  ]);
  const firstRow = {
    view: "front",
    pass: "beauty",
    success: true,
    file: "one.png",
    fileSha256: one,
    time: { seconds: 0, frame: 0 },
  };
  const single = {
    revision: "a".repeat(40),
    state: "complete",
    subject: { name: "walk" },
    rows: [firstRow],
    diagnostics: { episodes: [] as unknown[], coverage: [checked] },
  };
  const adjacent = {
    ...single,
    rows: [
      firstRow,
      { ...firstRow, file: "two.png", fileSha256: two, time: { seconds: 0.5, frame: 1 } },
    ],
    diagnostics: { episodes: [] as unknown[], coverage: [{ ...checked, last, samples: 2 }] },
  };

  /** The state and the message of a check. */
  function judge(
    check: IAutoMovieProductionCheckCapture,
    record: unknown,
    present: ReadonlyMap<string, string | null> = digests,
  ): readonly string[] {
    const { state, message, evidence } = AutoMovieCompilerCheckJudging.capture({
      check,
      record,
      digests: present,
    });
    assert.equal(evidence, check.record);
    return [state, message];
  }

  test("keeps the three capture-record recovery messages", () => {
    const cases = [
      [undefined, "Run the scoped capture to write its record."],
      [{ state: "running" }, "The capture has not finished."],
      [{ state: "complete", rows: [] }, "Capture the selected subject with its diagnostic enabled."],
    ] as const;
    for (const [record, message] of cases)
      assert.deepEqual(judge(still, record), ["unobserved", message]);
    assert.deepEqual(judge({ ...still, subject: "run" }, single), [
      "unobserved",
      "Capture the selected subject with its diagnostic enabled.",
    ]);
  });

  test("passes a sample only through its own view and pass", () => {
    assert.deepEqual(judge(still, single), ["passed", "1 requested sample checked."]);
    assert.equal(judge({ ...still, pass: "albedo" }, single)[0], "unobserved");
    assert.deepEqual(
      judge(still, { ...single, rows: [firstRow, { ...firstRow, view: "rear" }] }),
      ["unobserved", "Capture the selected interval through only front / beauty; this audit combines other views or passes."],
    );
    assert.deepEqual(judge({ ...still, at: { type: "second", second: 9 } }, single), [
      "unobserved",
      "The requested samples were not captured.",
    ]);
  });

  test("needs unchanged bytes and checked coverage for every frame of an interval", () => {
    const partial: string =
      "Only 1/2 requested samples have checked coverage and matching stills. Recapture the requested samples.";
    assert.deepEqual(judge(interval, adjacent), ["passed", "2 requested samples checked."]);
    assert.deepEqual(judge(interval, single), ["unobserved", partial]);
    for (const present of [null, one, undefined])
      assert.deepEqual(
        judge(
          interval,
          adjacent,
          new Map([["one.png", one], ...(present === undefined ? [] : [["two.png", present] as const])]),
        ),
        ["unobserved", partial],
      );
    // A range that skipped a frame proves none of them.
    assert.match(
      judge(interval, {
        ...adjacent,
        diagnostics: { episodes: [], coverage: [{ ...checked, last, samples: 1 }] },
      })[1]!,
      /^Only 0\/2 /u,
    );
  });

  test("names each still that it needs once, and none when the record settles the check", () => {
    const { stills } = AutoMovieCompilerCheckJudging;
    assert.deepEqual(stills({ check: interval, record: adjacent }), ["one.png", "two.png"]);
    assert.deepEqual(stills({ check: still, record: adjacent }), ["one.png"]);
    assert.deepEqual(stills({ check: still, record: { ...single, rows: [firstRow, firstRow] } }), ["one.png"]);
    assert.deepEqual(stills({ check: { ...still, occurrence: "shot/1" }, record: single }), []);
    assert.deepEqual(stills({ check: still, record: { state: "running" } }), []);
  });

  test("fails on a confirmed finding at the chosen time and leaves a neighboring or possible one open", () => {
    const finding = {
      check: "support",
      key: "foot",
      code: "unsupported-foot",
      paths: ["foot"],
      category: "error",
      confidence: "confirmed",
      message: "Foot leaves its support.",
      witness: {},
    };
    const found = (time: typeof first, change: object = {}): unknown => {
      const observation = { time, finding: { ...finding, ...change } };
      return {
        ...adjacent,
        diagnostics: {
          ...adjacent.diagnostics,
          episodes: [{ scope: "shot/0", first: observation, worst: observation, last: time, samples: 1 }],
        },
      };
    };
    const open: string =
      "Retake the finding's interval to separate possible or neighboring defects.";
    assert.deepEqual(judge(interval, found(last)), ["failed", finding.message]);
    assert.deepEqual(judge(interval, found(last, { confidence: "candidate" })), ["unobserved", open]);
    assert.deepEqual(judge(interval, found(last, { key: "hand" }))[0], "passed");
    assert.deepEqual(judge(interval, found({ filmTime: 2, outputFrame: 4 }))[0], "passed");
  });

  test("leaves an interval open where the comparison lacks coverage of an error", () => {
    const unmatched = (uncovered?: unknown): unknown => ({
      ...adjacent,
      comparison: {
        findings: {
          success: true,
          entries: [
            {
              state: "unmatched",
              category: "error",
              scope: "shot/0",
              check: "support",
              key: "foot",
              ...(uncovered === undefined ? {} : { uncovered }),
            },
          ],
        },
      },
    });
    assert.deepEqual(judge(interval, unmatched()), [
      "unobserved",
      "The comparison lacks coverage of an error affecting this selection. Capture both affected intervals.",
    ]);
    assert.equal(judge(interval, unmatched([{ start: 0.5, end: 1 }]))[0], "unobserved");
    assert.equal(judge(interval, unmatched([{ start: 1, end: 2 }]))[0], "passed");
  });

  test("handles framed and frameless coverage modes with covering failure dominance", () => {
    const framelessRow = {
      view: "front",
      pass: "beauty",
      success: true,
      file: "one.png",
      fileSha256: one,
      time: { seconds: 0, frame: null },
    };
    // Frameless cell covered by a frame-indexed singleton range at filmTime=0 passes.
    assert.deepEqual(
      judge(still, { ...single, rows: [framelessRow], diagnostics: { episodes: [], coverage: [checked] } }),
      ["passed", "1 requested sample checked."],
    );
    // Frameless cell covered by both passing and failing singleton ranges fails coverage (failure dominates).
    const failedCoverage = {
      ...checked.coverage,
      success: false as const,
      type: "deferred" as const,
      reason: "Deferred due to work budget.",
    };
    const failedSingleton = {
      ...checked,
      first: { filmTime: 0 },
      last: { filmTime: 0 },
      coverage: failedCoverage,
    };
    assert.match(
      judge(still, {
        ...single,
        rows: [framelessRow],
        diagnostics: { episodes: [], coverage: [checked, failedSingleton] },
      })[1]!,
      /^Only 0\/1 /u,
    );
    // Framed cell covered by passing contiguous frame span AND failing frameless singleton is excluded.
    assert.match(
      judge(interval, {
        ...adjacent,
        diagnostics: {
          episodes: [],
          coverage: [{ ...checked, last, samples: 2 }, failedSingleton],
        },
      })[1]!,
      /^Only 1\/2 /u,
    );
    // Framed cell covered by passing frameless singleton AND failing contiguous frame span is excluded.
    const passingFrameless = {
      ...checked,
      first: { filmTime: 0 },
      last: { filmTime: 0 },
      coverage: { ...checked.coverage, success: true },
    };
    const failingFrameSpan = {
      ...checked,
      last,
      samples: 2,
      coverage: failedCoverage,
    };
    assert.match(
      judge(still, {
        ...single,
        diagnostics: {
          episodes: [],
          coverage: [passingFrameless, failingFrameSpan],
        },
      })[1]!,
      /^Only 0\/1 /u,
    );
  });

  test.each([64, 128])(
    "indexes %i coverage spans once and streams episodes without scanning past first confirmed failure",
    (n) => {
      const check: IAutoMovieProductionCheckCapture = {
        ...still,
        at: { type: "frames", fromFrame: 0, endFrame: n },
      };
      const rows = Array.from({ length: n }, (_, i) => ({
        view: "front",
        pass: "beauty",
        success: true,
        file: `f${i}.png`,
        fileSha256: one,
        time: { seconds: i / 24, frame: i },
      }));
      const map = new Map<string, string | null>(rows.map((r) => [r.file, one]));
      const rawCoverage = Array.from({ length: n }, (_, i) => ({
        scope: "shot/0",
        first: { filmTime: i / 24, outputFrame: i },
        last: { filmTime: i / 24, outputFrame: i },
        samples: 1,
        coverage: { check: "support", key: "foot", success: true, required: true },
      }));
      const baseRecord = {
        revision: "a".repeat(40),
        state: "complete",
        subject: { name: "walk" },
        rows,
        diagnostics: { episodes: [] as unknown[], coverage: rawCoverage },
      };
      // Instrument both array index reads AND surviving range field reads (`first`, `last`, `samples`,
      // `coverage`) on every coverage entry, so an old O(D*C) scan over filtered ranges would blow up
      // quadratically (O(n^2)) at n=64 and 2n=128 while the indexed lookup stays strictly O(n).
      let coverageReads: number = 0;
      let coverageFieldReads: number = 0;
      let episodeReads: number = 0;
      const realObserve = AutoMovieGeometryCaptureRecord.observe;
      using _observe = vi.spyOn(AutoMovieGeometryCaptureRecord, "observe").mockImplementation((rec) => {
        const res = realObserve(rec);
        if (!res.success) return res;
        const wrapCoverage = (item: typeof res.value.coverage[number]) =>
          new Proxy(item, {
            get(target, prop, receiver) {
              if (prop === "first" || prop === "last" || prop === "samples" || prop === "coverage")
                ++coverageFieldReads;
              return Reflect.get(target, prop, receiver);
            },
          });
        const wrappedCoverage = res.value.coverage.map(wrapCoverage);
        const countIndex = <T,>(arr: readonly T[], bump: () => void): readonly T[] =>
          new Proxy(arr, {
            get(target, prop, receiver) {
              if (typeof prop === "string" && /^\d+$/u.test(prop)) bump();
              return Reflect.get(target, prop, receiver);
            },
          });
        return {
          ...res,
          value: {
            ...res.value,
            coverage: countIndex(wrappedCoverage, () => {
              ++coverageReads;
            }),
            episodes: countIndex(res.value.episodes, () => {
              ++episodeReads;
            }),
          },
        };
      });
      assert.deepEqual(judge(check, baseRecord, map), ["passed", `${n} requested samples checked.`]);
      // Single linear pass over coverage AND surviving range fields (old O(D*C) nested scan reads > n*n).
      assert.equal(coverageReads, n, `expected exact single pass ${n}, got ${coverageReads}`);
      assert.equal(
        coverageFieldReads,
        4 * n,
        `expected exact linear surviving-field reads ${4 * n}, got ${coverageFieldReads}`,
      );

      // Edge cases: reversed and noncontiguous ranges do not cover; shuffled overlapping pass/fail
      // spans (failure dominates), equal-time mixed framed/frameless endpoints, wrong scope ignored,
      // and digest mismatch.
      const half: number = n >> 1;
      const failCov = {
        check: "support",
        key: "foot",
        success: false,
        required: true,
        type: "deferred",
        reason: "deferred",
      };
      const reversedRange = {
        scope: "shot/0",
        first: { filmTime: 10 / 24, outputFrame: 10 },
        last: { filmTime: 2 / 24, outputFrame: 2 },
        samples: 9,
        coverage: { check: "support", key: "foot", success: true, required: true },
      };
      assert.match(
        judge(check, { ...baseRecord, diagnostics: { episodes: [], coverage: [reversedRange] } }, map)[1]!,
        new RegExp(`^Only 0/${n} `, "u"),
      );
      const noncontiguousRange = {
        scope: "shot/0",
        first: { filmTime: 0, outputFrame: 0 },
        last: { filmTime: 5 / 24, outputFrame: 5 },
        samples: 3,
        coverage: { check: "support", key: "foot", success: true, required: true },
      };
      assert.match(
        judge(check, { ...baseRecord, diagnostics: { episodes: [], coverage: [noncontiguousRange] } }, map)[1]!,
        new RegExp(`^Only 0/${n} `, "u"),
      );
      const shuffledMixed = [
        // Wrong scope failure must be ignored.
        {
          scope: "shot/other",
          first: { filmTime: 0, outputFrame: 0 },
          last: { filmTime: (n - 1) / 24, outputFrame: n - 1 },
          samples: n,
          coverage: failCov,
        },
        reversedRange,
        noncontiguousRange,
        // Shuffled upper and lower contiguous pass spans covering 0..n-1.
        {
          scope: "shot/0",
          first: { filmTime: half / 24, outputFrame: half },
          last: { filmTime: (n - 1) / 24, outputFrame: n - 1 },
          samples: n - half,
          coverage: { check: "support", key: "foot", success: true, required: true },
        },
        {
          scope: "shot/0",
          first: { filmTime: 0, outputFrame: 0 },
          last: { filmTime: half / 24, outputFrame: half },
          samples: half + 1,
          coverage: { check: "support", key: "foot", success: true, required: true },
        },
      ];
      assert.deepEqual(
        judge(check, { ...baseRecord, diagnostics: { episodes: [], coverage: shuffledMixed } }, map),
        ["passed", `${n} requested samples checked.`],
      );
      // Adding a single overlapping failure span at the midpoint dominates the passing spans.
      const withOverlapFail = [
        ...shuffledMixed,
        {
          scope: "shot/0",
          first: { filmTime: half / 24, outputFrame: half },
          last: { filmTime: half / 24, outputFrame: half },
          samples: 1,
          coverage: failCov,
        },
      ];
      assert.match(
        judge(check, { ...baseRecord, diagnostics: { episodes: [], coverage: withOverlapFail } }, map)[1]!,
        new RegExp(`^Only ${n - 1}/${n} `, "u"),
      );
      // Equal-time mixed framed/frameless endpoint: frameless failure at frame 0 dominates framed pass.
      const withMixedFramelessFail = [
        ...shuffledMixed,
        {
          scope: "shot/0",
          first: { filmTime: 0, outputFrame: 0 },
          last: { filmTime: 0 },
          samples: 1,
          coverage: failCov,
        },
      ];
      assert.match(
        judge(check, { ...baseRecord, diagnostics: { episodes: [], coverage: withMixedFramelessFail } }, map)[1]!,
        new RegExp(`^Only ${n - 1}/${n} `, "u"),
      );
      // Digest mismatch drops the tampered cell.
      const tampered = new Map(map);
      tampered.set("f0.png", "f".repeat(64));
      assert.match(
        judge(check, baseRecord, tampered)[1]!,
        new RegExp(`^Only ${n - 1}/${n} `, "u"),
      );

      // Streaming episodes: stops immediately at the first confirmed chosen error (index 1)
      // even after a candidate overlap at index 0, leaving the remaining n-element suffix untouched.
      const confirmedError = {
        scope: "shot/0",
        first: {
          time: { filmTime: 0, outputFrame: 0 },
          finding: {
            check: "support", key: "foot", code: "unsupported-foot", paths: ["foot"],
            category: "error", confidence: "confirmed", message: "Early confirmed failure.", witness: {},
          },
        },
        worst: {
          time: { filmTime: 0, outputFrame: 0 },
          finding: {
            check: "support", key: "foot", code: "unsupported-foot", paths: ["foot"],
            category: "error", confidence: "confirmed", message: "Early confirmed failure.", witness: {},
          },
        },
        last: { filmTime: 0, outputFrame: 0 },
        samples: 1,
      };
      const candidateEpisode = {
        ...confirmedError,
        first: { ...confirmedError.first, finding: { ...confirmedError.first.finding, confidence: "candidate", message: "Candidate." } },
        worst: { ...confirmedError.worst, finding: { ...confirmedError.worst.finding, confidence: "candidate", message: "Candidate." } },
      };
      const rawEpisodes = [candidateEpisode, confirmedError, ...Array.from({ length: n }, () => candidateEpisode)];
      episodeReads = 0;
      const verdict = AutoMovieCompilerCheckJudging.capture({
        check,
        record: { ...baseRecord, diagnostics: { episodes: rawEpisodes, coverage: rawCoverage } },
        digests: map,
      });
      assert.equal(verdict.state, "failed");
      assert.equal(verdict.message, "Early confirmed failure.");
      // Stops immediately at index 1 (reads only indices 0 and 1, never the remaining n episodes).
      assert.equal(episodeReads, 2, `expected early-exit episode reads === 2, got ${episodeReads}`);

      // Positive control: candidate overlap with no confirmed error still returns "unobserved".
      const candidateOnly = judge(
        check,
        { ...baseRecord, diagnostics: { episodes: [candidateEpisode], coverage: rawCoverage } },
        map,
      );
      assert.equal(candidateOnly[0], "unobserved");
    },
  );
});
