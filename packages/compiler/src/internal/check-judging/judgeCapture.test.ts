import type { IAutoMovieProductionCheckCapture } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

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
});
