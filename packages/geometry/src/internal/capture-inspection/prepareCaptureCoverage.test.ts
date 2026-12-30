import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryCaptureRecord } from "../../render/AutoMovieGeometryCaptureRecord";
import { prepareCaptureCoverage } from "./prepareCaptureCoverage";

function clock(filmTime: number, outputFrame?: number, time: number = 0) {
  return {
    filmTime,
    ...(outputFrame === undefined ? {} : { outputFrame }),
    shot: { path: "turn", time },
  };
}

function makeRecord(overrides: {
  readonly subject?: string;
  readonly rows?: readonly Record<string, unknown>[];
  readonly coverage?: readonly Record<string, unknown>[];
  readonly episodes?: readonly Record<string, unknown>[];
  readonly unmatched?: readonly Record<string, unknown>[];
} = {}) {
  return {
    state: "complete",
    subject: { name: overrides.subject ?? "film" },
    files: ["f0.png", "f1.png"],
    rows: overrides.rows ?? [
      {
        index: 0,
        name: "f0",
        sheet: "sheet.png",
        row: 0,
        column: 0,
        label: null,
        selection: { kind: "whole", parts: [] },
        view: "front",
        pass: "colour",
        time: { seconds: 1, frame: 24 },
        success: true,
        file: "f0.png",
        hash: "p0",
        fileSha256: "a".repeat(64),
        backend: null,
        camera: null,
        repeat: null,
        resolved: null,
      },
      {
        index: 1,
        name: "f1",
        sheet: "sheet.png",
        row: 0,
        column: 1,
        label: null,
        selection: { kind: "whole", parts: [] },
        view: "front",
        pass: "colour",
        time: { seconds: 1.5, frame: 25 },
        success: true,
        file: "f1.png",
        hash: "p1",
        fileSha256: "b".repeat(64),
        backend: null,
        camera: null,
        repeat: null,
        resolved: null,
      },
    ],
    diagnostics: {
      observedOutputFrames: 2,
      expectedOutputFrames: 2,
      hasBlockingFinding: false,
      unresolvedRequiredCoverage: false,
      episodes: overrides.episodes ?? [],
      coverage: overrides.coverage ?? [
        {
          scope: "turn",
          first: clock(1, 24, 0),
          last: clock(1.5, 25, 0.5),
          samples: 2,
          coverage: {
            check: "contact",
            key: "walker",
            required: true,
            success: true,
          },
        },
      ],
    },
    comparison: {
      findings: {
        success: true,
        entries: overrides.unmatched ?? [],
      },
    },
  };
}

const QUERY = {
  subject: "film",
  occurrence: "turn",
  view: "front" as const,
  pass: "colour" as const,
  at: { type: "frames" as const, fromFrame: 24, endFrame: 26 },
  diagnostic: { check: "contact", key: "walker" },
};

test("one valid still covers a repeated frame once and the end frame is excluded", () => {
  const observed = AutoMovieGeometryCaptureRecord.observe(makeRecord());
  assert.ok(observed.success);
  const capture = observed.value;
  const [first, second] = capture.rows;
  assert.ok(first?.success && second?.success);
  let episodes: number = 0;
  let unmatched: number = 0;
  const prepared = prepareCaptureCoverage({
    ...observed,
    value: {
      ...capture,
      rows: [
        { ...first, file: "bad.png" },
        first,
        { ...first },
        second,
        { ...second, file: "outside.png", time: { seconds: 2, frame: 26 } },
      ],
      get episodes() { ++episodes; return capture.episodes; },
      get unmatched() { ++unmatched; return capture.unmatched; },
    },
  }, QUERY);
  assert.equal(prepared.type, "cells");
  assert.equal(prepared.cells.length, 4);
  assert.deepEqual(prepared.stills, ["bad.png", first.file, second.file]);
  const digests = new Map([["bad.png", "0".repeat(64)], [first.file, first.fileSha256]]);
  assert.deepEqual(prepared.evaluate(digests), {
    state: "unobserved", reason: "incomplete-stills", observed: 1, expected: 2,
  });
  assert.deepEqual([episodes, unmatched], [0, 0]);
  digests.set(second.file, second.fileSha256);
  assert.deepEqual(prepared.evaluate(digests), { state: "passed", observed: 2 });
  assert.deepEqual([episodes, unmatched], [1, 1]);
});

test("settles invalid, mismatched, mixed, empty, and failed capture records without still demand", (): void => {
  const missing = AutoMovieGeometryCaptureRecord.prepareCoverage(null, QUERY);
  assert.equal(missing.type, "settled");
  assert.equal(missing.outcome.reason, "observation-error");
  assert.deepEqual(missing.stills, []);

  const wrongSubject = AutoMovieGeometryCaptureRecord.prepareCoverage(
    makeRecord({ subject: "other" }),
    QUERY,
  );
  assert.equal(wrongSubject.type, "settled");
  assert.deepEqual(wrongSubject.outcome, { state: "unobserved", reason: "other-subject" });
  assert.deepEqual(wrongSubject.stills, []);

  const mixedView = AutoMovieGeometryCaptureRecord.prepareCoverage(
    makeRecord({
      rows: [
        { ...makeRecord().rows[0], view: "side" },
        makeRecord().rows[1],
      ],
    }),
    QUERY,
  );
  assert.equal(mixedView.type, "settled");
  assert.deepEqual(mixedView.outcome, { state: "unobserved", reason: "mixed-view-or-pass" });

  const noSamples = AutoMovieGeometryCaptureRecord.prepareCoverage(
    makeRecord(),
    { ...QUERY, at: { type: "frames", fromFrame: 40, endFrame: 42 } },
  );
  assert.equal(noSamples.type, "settled");
  assert.deepEqual(noSamples.outcome, { state: "unobserved", reason: "no-samples" });

  const drawFailed = AutoMovieGeometryCaptureRecord.prepareCoverage(
    makeRecord({
      rows: [
        { ...makeRecord().rows[0], success: false, file: null, hash: null, fileSha256: undefined },
        makeRecord().rows[1],
      ],
    }),
    QUERY,
  );
  assert.equal(drawFailed.type, "settled");
  assert.deepEqual(drawFailed.outcome, { state: "failed", reason: "draw-failed" });
  assert.deepEqual(drawFailed.stills, []);
});

test("enforces frame coverage dominance, digest completeness, episode intersections, and unmatched intervals", (): void => {
  const record = makeRecord();
  let rowReads: number = 0;
  const clean = AutoMovieGeometryCaptureRecord.prepareCoverage({
    ...record,
    get rows() {
      ++rowReads;
      return record.rows;
    },
  }, QUERY);
  assert.equal(rowReads, 1);
  assert.equal(clean.type, "cells");
  assert.deepEqual(clean.stills, ["f0.png", "f1.png"]);
  const digests = new Map<string, string | null>([
    ["f0.png", "a".repeat(64)],
    ["f1.png", "b".repeat(64)],
  ]);
  assert.deepEqual(clean.evaluate(digests), { state: "passed", observed: 2 });
  assert.equal(rowReads, 1, "digest evaluation must reuse the admitted observation");
  assert.deepEqual(
    clean.evaluate(new Map<string, string | null>([["f0.png", "a".repeat(64)], ["f1.png", "bad"]])),
    { state: "unobserved", reason: "incomplete-stills", observed: 1, expected: 2 },
  );

  // Failing coverage span dominates overlapping passing span on frame 25.
  const failDominates = AutoMovieGeometryCaptureRecord.prepareCoverage(
    makeRecord({
      coverage: [
        {
          scope: "turn",
          first: clock(1, 24, 0),
          last: clock(1.5, 25, 0.5),
          samples: 2,
          coverage: { check: "contact", key: "walker", required: true, success: true },
        },
        {
          scope: "turn",
          first: clock(1.5, 25, 0.5),
          last: clock(1.5, 25, 0.5),
          samples: 1,
          coverage: {
            check: "contact",
            key: "walker",
            required: true,
            success: false,
            type: "deferred",
            reason: "occluded",
          },
        },
      ],
    }),
    QUERY,
  );
  assert.equal(failDominates.type, "cells");
  assert.deepEqual(failDominates.stills, ["f0.png"]);
  assert.deepEqual(failDominates.evaluate(digests), {
    state: "unobserved",
    reason: "incomplete-stills",
    observed: 1,
    expected: 2,
  });

  // Confirmed error at chosen time fails; neighboring or non-confirmed overlapping episode yields unobserved.
  const confirmed = AutoMovieGeometryCaptureRecord.prepareCoverage(
    makeRecord({
      episodes: [
        {
          scope: "turn",
          first: {
            time: clock(1, 24, 0),
            finding: {
              check: "contact",
              key: "walker",
              code: "gap",
              paths: ["walker"],
              category: "error",
              confidence: "confirmed",
              message: "Foot lost contact.",
              witness: { time: clock(1.5, 25, 0.5), interval: { start: 1, end: 1.5 } },
            },
          },
          worst: {
            time: clock(1.5, 25, 0.5),
            finding: {
              check: "contact",
              key: "walker",
              code: "gap",
              paths: ["walker"],
              category: "error",
              confidence: "confirmed",
              message: "Foot lost contact.",
              witness: { time: clock(1.5, 25, 0.5), interval: { start: 1, end: 1.5 } },
            },
          },
          last: clock(1.5, 25, 0.5),
          samples: 2,
        },
      ],
    }),
    QUERY,
  );
  assert.equal(confirmed.type, "cells");
  assert.deepEqual(confirmed.evaluate(digests), {
    state: "failed",
    reason: "confirmed-episode",
    message: "Foot lost contact.",
  });

  const neighborOverlap = AutoMovieGeometryCaptureRecord.prepareCoverage(
    makeRecord({
      episodes: [
        {
          scope: "turn",
          first: {
            time: clock(0.5, 12, 0),
            finding: {
              check: "contact",
              key: "walker",
              code: "gap",
              paths: ["walker"],
              category: "error",
              confidence: "confirmed",
              message: "Outside chosen frames.",
              witness: { time: clock(0.5, 12, 0), interval: { start: 0.5, end: 1.25 } },
            },
          },
          worst: {
            time: clock(0.5, 12, 0),
            finding: {
              check: "contact",
              key: "walker",
              code: "gap",
              paths: ["walker"],
              category: "error",
              confidence: "confirmed",
              message: "Outside chosen frames.",
              witness: { time: clock(0.5, 12, 0), interval: { start: 0.5, end: 1.25 } },
            },
          },
          last: clock(1.25, 22, 0.25),
          samples: 2,
        },
      ],
    }),
    QUERY,
  );
  assert.equal(neighborOverlap.type, "cells");
  assert.deepEqual(neighborOverlap.evaluate(digests), {
    state: "unobserved",
    reason: "overlapping-episode",
  });

  // Unmatched error with overlapping uncovered interval yields unmatched-coverage.
  const unmatched = AutoMovieGeometryCaptureRecord.prepareCoverage(
    makeRecord({
      unmatched: [
        {
          scope: "turn",
          check: "contact",
          key: "walker",
          state: "unmatched",
          category: "error",
          uncovered: [{ start: 1.25, end: 2.0 }],
        },
      ],
    }),
    QUERY,
  );
  assert.equal(unmatched.type, "cells");
  assert.deepEqual(unmatched.evaluate(digests), {
    state: "unobserved",
    reason: "unmatched-coverage",
  });
});

test.each([64, 128])(
  "indexes %i coverage spans once and streams episodes without scanning past first confirmed failure",
  (n): void => {
    const one: string = "1".repeat(64);
    const query = {
      subject: "walk",
      occurrence: "shot/0",
      view: "front" as const,
      pass: "beauty" as const,
      at: { type: "frames" as const, fromFrame: 0, endFrame: n },
      diagnostic: { check: "support", key: "foot" },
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

    const runWithCounters = (
      record: unknown,
      present: ReadonlyMap<string, string | null> = map,
    ) => {
      let coverageReads: number = 0;
      let coverageFieldReads: number = 0;
      let episodeReads: number = 0;
      const observed = AutoMovieGeometryCaptureRecord.observe(record);
      assert.ok(observed.success);
      const wrapCoverage = (item: (typeof observed.value.coverage)[number]) =>
        new Proxy(item, {
          get(target, prop, receiver) {
            if (prop === "first" || prop === "last" || prop === "samples" || prop === "coverage")
              ++coverageFieldReads;
            return Reflect.get(target, prop, receiver);
          },
        });
      const countIndex = <T,>(arr: readonly T[], bump: () => void): readonly T[] =>
        new Proxy(arr, {
          get(target, prop, receiver) {
            if (typeof prop === "string" && /^\d+$/u.test(prop)) bump();
            return Reflect.get(target, prop, receiver);
          },
        });
      const proxied = {
        ...observed,
        value: {
          ...observed.value,
          coverage: countIndex(observed.value.coverage.map(wrapCoverage), () => {
            ++coverageReads;
          }),
          episodes: countIndex(observed.value.episodes, () => {
            ++episodeReads;
          }),
        },
      };
      const prepared = prepareCaptureCoverage(proxied, query);
      assert.equal(prepared.type, "cells");
      const verdict = prepared.evaluate(present);
      return { verdict, coverageReads, coverageFieldReads, episodeReads };
    };

    const clean = runWithCounters(baseRecord);
    assert.deepEqual(clean.verdict, { state: "passed", observed: n });
    assert.equal(clean.coverageReads, n);
    assert.equal(clean.coverageFieldReads, 4 * n);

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
    assert.deepEqual(
      runWithCounters({ ...baseRecord, diagnostics: { episodes: [], coverage: [reversedRange] } }).verdict,
      { state: "unobserved", reason: "incomplete-stills", observed: 0, expected: n },
    );
    const noncontiguousRange = {
      scope: "shot/0",
      first: { filmTime: 0, outputFrame: 0 },
      last: { filmTime: 5 / 24, outputFrame: 5 },
      samples: 3,
      coverage: { check: "support", key: "foot", success: true, required: true },
    };
    assert.deepEqual(
      runWithCounters({ ...baseRecord, diagnostics: { episodes: [], coverage: [noncontiguousRange] } }).verdict,
      { state: "unobserved", reason: "incomplete-stills", observed: 0, expected: n },
    );
    const shuffledMixed = [
      {
        scope: "shot/other",
        first: { filmTime: 0, outputFrame: 0 },
        last: { filmTime: (n - 1) / 24, outputFrame: n - 1 },
        samples: n,
        coverage: failCov,
      },
      reversedRange,
      noncontiguousRange,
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
      runWithCounters({ ...baseRecord, diagnostics: { episodes: [], coverage: shuffledMixed } }).verdict,
      { state: "passed", observed: n },
    );
    assert.deepEqual(
      runWithCounters({
        ...baseRecord,
        diagnostics: {
          episodes: [],
          coverage: [
            ...shuffledMixed,
            {
              scope: "shot/0",
              first: { filmTime: half / 24, outputFrame: half },
              last: { filmTime: half / 24, outputFrame: half },
              samples: 1,
              coverage: failCov,
            },
          ],
        },
      }).verdict,
      { state: "unobserved", reason: "incomplete-stills", observed: n - 1, expected: n },
    );
    assert.deepEqual(
      runWithCounters({
        ...baseRecord,
        diagnostics: {
          episodes: [],
          coverage: [
            ...shuffledMixed,
            {
              scope: "shot/0",
              first: { filmTime: 0, outputFrame: 0 },
              last: { filmTime: 0 },
              samples: 1,
              coverage: failCov,
            },
          ],
        },
      }).verdict,
      { state: "unobserved", reason: "incomplete-stills", observed: n - 1, expected: n },
    );
    const tampered = new Map(map);
    tampered.set("f0.png", "f".repeat(64));
    assert.deepEqual(
      runWithCounters(baseRecord, tampered).verdict,
      { state: "unobserved", reason: "incomplete-stills", observed: n - 1, expected: n },
    );

    const confirmedError = {
      scope: "shot/0",
      first: {
        time: { filmTime: 0, outputFrame: 0 },
        finding: {
          check: "support",
          key: "foot",
          code: "unsupported-foot",
          paths: ["foot"],
          category: "error",
          confidence: "confirmed",
          message: "Early confirmed failure.",
          witness: {},
        },
      },
      worst: {
        time: { filmTime: 0, outputFrame: 0 },
        finding: {
          check: "support",
          key: "foot",
          code: "unsupported-foot",
          paths: ["foot"],
          category: "error",
          confidence: "confirmed",
          message: "Early confirmed failure.",
          witness: {},
        },
      },
      last: { filmTime: 0, outputFrame: 0 },
      samples: 1,
    };
    const candidateEpisode = {
      ...confirmedError,
      first: {
        ...confirmedError.first,
        finding: { ...confirmedError.first.finding, confidence: "candidate", message: "Candidate." },
      },
      worst: {
        ...confirmedError.worst,
        finding: { ...confirmedError.worst.finding, confidence: "candidate", message: "Candidate." },
      },
    };
    const rawEpisodes = [
      candidateEpisode,
      confirmedError,
      ...Array.from({ length: n }, () => candidateEpisode),
    ];
    const streamed = runWithCounters({
      ...baseRecord,
      diagnostics: { episodes: rawEpisodes, coverage: rawCoverage },
    });
    assert.deepEqual(streamed.verdict, {
      state: "failed",
      reason: "confirmed-episode",
      message: "Early confirmed failure.",
    });
    assert.equal(streamed.episodeReads, 2);

    const candidateOnly = runWithCounters({
      ...baseRecord,
      diagnostics: { episodes: [candidateEpisode], coverage: rawCoverage },
    });
    assert.deepEqual(candidateOnly.verdict, {
      state: "unobserved",
      reason: "overlapping-episode",
    });
  },
);

test.each([64, 128])(
  "scans %i rows in a single pass with early mixed-view exit, second-mode dominance, unmatched boundaries, and repeat-evaluate reuse",
  (n): void => {
    const one: string = "2".repeat(64);
    const query = {
      subject: "walk",
      occurrence: "shot/0",
      view: "front" as const,
      pass: "beauty" as const,
      at: { type: "frames" as const, fromFrame: 0, endFrame: n },
      diagnostic: { check: "support", key: "foot" },
    };
    const rows = Array.from({ length: n }, (_, i) => ({
      view: "front",
      pass: "beauty",
      success: true,
      file: `s${i}.png`,
      fileSha256: one,
      time: { seconds: i / 24, frame: i },
    }));
    const rawCoverage = Array.from({ length: n }, (_, i) => ({
      scope: "shot/0",
      first: { filmTime: i / 24, outputFrame: i },
      last: { filmTime: i / 24, outputFrame: i },
      samples: 1,
      coverage: { check: "support", key: "foot", success: true, required: true },
    }));
    const baseRecord = {
      revision: "b".repeat(40),
      state: "complete",
      subject: { name: "walk" },
      rows,
      diagnostics: { episodes: [] as unknown[], coverage: rawCoverage },
    };
    const digests = new Map<string, string | null>(rows.map((r) => [r.file, one]));

    // 1. Clean single pass reads rows exactly n times (not 3n) and repeat evaluate() does 0 extra row/coverage reads.
    const observed = AutoMovieGeometryCaptureRecord.observe(baseRecord);
    assert.ok(observed.success);
    let rowReads: number = 0;
    let covReads: number = 0;
    const countIndex = <T,>(arr: readonly T[], bump: () => void): readonly T[] =>
      new Proxy(arr, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) bump();
          return Reflect.get(target, prop, receiver);
        },
      });
    const prepared = prepareCaptureCoverage(
      {
        ...observed,
        value: {
          ...observed.value,
          rows: countIndex(observed.value.rows, () => { ++rowReads; }),
          coverage: countIndex(observed.value.coverage, () => { ++covReads; }),
        },
      },
      query,
    );
    assert.equal(prepared.type, "cells");
    assert.equal(rowReads, n);
    assert.equal(covReads, n);
    assert.deepEqual(prepared.evaluate(digests), { state: "passed", observed: n });
    assert.deepEqual(prepared.evaluate(digests), { state: "passed", observed: n });
    assert.equal(rowReads, n);
    assert.equal(covReads, n);

    // 2. Early exit on first mixed-view row stops at index 1 (reads === 2 << n).
    const mixedRows = rows.map((r, i) => (i === 1 ? { ...r, view: "side" } : r));
    const mixedObs = AutoMovieGeometryCaptureRecord.observe({ ...baseRecord, rows: mixedRows });
    assert.ok(mixedObs.success);
    let mixedRowReads: number = 0;
    const mixedPrepared = prepareCaptureCoverage(
      {
        ...mixedObs,
        value: {
          ...mixedObs.value,
          rows: countIndex(mixedObs.value.rows, () => { ++mixedRowReads; }),
        },
      },
      query,
    );
    assert.equal(mixedPrepared.type, "settled");
    assert.deepEqual(mixedPrepared.outcome, { state: "unobserved", reason: "mixed-view-or-pass" });
    assert.equal(mixedRowReads, 2);

    // 3. Second-mode query with frame: null rows respects frameless fail dominance & edit/undo parity.
    const secondQuery = {
      ...QUERY,
      at: { type: "second" as const, second: 1 },
    };
    const framelessRow = {
      ...makeRecord().rows[0],
      time: { seconds: 1, frame: null },
    };
    const secondPassRec = makeRecord({
      rows: [framelessRow],
      coverage: [
        {
          scope: "turn",
          first: { filmTime: 1, shot: { path: "turn", time: 0 } },
          last: { filmTime: 1, shot: { path: "turn", time: 0 } },
          samples: 1,
          coverage: { check: "contact", key: "walker", required: true, success: true },
        },
      ],
    });
    const beforeJson: string = JSON.stringify(secondPassRec);
    const secondDigests = new Map<string, string | null>([["f0.png", "a".repeat(64)]]);
    const secOk = AutoMovieGeometryCaptureRecord.prepareCoverage(secondPassRec, secondQuery);
    assert.equal(secOk.type, "cells");
    assert.deepEqual(secOk.evaluate(secondDigests), { state: "passed", observed: 1 });
    assert.equal(JSON.stringify(secondPassRec), beforeJson);

    const secFailRec = makeRecord({
      rows: [framelessRow],
      coverage: [
        ...(secondPassRec.diagnostics.coverage as readonly Record<string, unknown>[]),
        {
          scope: "turn",
          first: { filmTime: 1, shot: { path: "turn", time: 0 } },
          last: { filmTime: 1, shot: { path: "turn", time: 0 } },
          samples: 1,
          coverage: {
            check: "contact",
            key: "walker",
            required: true,
            success: false,
            type: "deferred",
            reason: "occluded",
          },
        },
      ],
    });
    const secFail = AutoMovieGeometryCaptureRecord.prepareCoverage(secFailRec, secondQuery);
    assert.equal(secFail.type, "cells");
    assert.deepEqual(secFail.stills, []);
    assert.deepEqual(secFail.evaluate(secondDigests), {
      state: "unobserved",
      reason: "incomplete-stills",
      observed: 0,
      expected: 1,
    });
    // Undo back to clean record yields identical verdict.
    const secUndo = AutoMovieGeometryCaptureRecord.prepareCoverage(secondPassRec, secondQuery);
    assert.equal(secUndo.type, "cells");
    assert.deepEqual(secUndo.evaluate(secondDigests), { state: "passed", observed: 1 });

    // 4. Unmatched interval boundaries: disjoint passes, touching endpoint / empty / undefined yields unmatched-coverage.
    const baseDigests = new Map<string, string | null>([
      ["f0.png", "a".repeat(64)],
      ["f1.png", "b".repeat(64)],
    ]);
    const makeUnmatched = (uncovered?: readonly { readonly start: number; readonly end: number }[]) =>
      AutoMovieGeometryCaptureRecord.prepareCoverage(
        makeRecord({
          unmatched: [
            {
              scope: "turn",
              check: "contact",
              key: "walker",
              state: "unmatched",
              category: "error",
              ...(uncovered === undefined ? {} : { uncovered }),
            },
          ],
        }),
        QUERY,
      );
    const disjointBefore = makeUnmatched([{ start: 0, end: 0.99 }]);
    assert.equal(disjointBefore.type, "cells");
    assert.deepEqual(disjointBefore.evaluate(baseDigests), { state: "passed", observed: 2 });
    const disjointAfter = makeUnmatched([{ start: 1.51, end: 2.0 }]);
    assert.equal(disjointAfter.type, "cells");
    assert.deepEqual(disjointAfter.evaluate(baseDigests), { state: "passed", observed: 2 });
    for (const touching of [[{ start: 0.5, end: 1.0 }], [{ start: 1.5, end: 2.0 }], [], undefined] as const) {
      const hit = makeUnmatched(touching);
      assert.equal(hit.type, "cells");
      assert.deepEqual(hit.evaluate(baseDigests), { state: "unobserved", reason: "unmatched-coverage" });
    }
  },
);
