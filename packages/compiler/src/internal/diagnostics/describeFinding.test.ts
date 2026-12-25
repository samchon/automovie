import type {
  IAutoMovieCompilerFinding,
  IAutoMovieErrorFeasible,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { describeFinding } from "./describeFinding";
import { finding } from "./finding";

describe("describeFinding", () => {
  test("names the place, what was expected and received, and the correction", () => {
    assert.equal(
      describeFinding(found(2)),
      [
        "error scene.ts:4:7 < cast.ts:9:1 $.statements[1].speed: It is too fast.",
        "  expected At most 1, received 2",
        "  Lower it.",
      ].join("\n"),
    );
  });

  test("leaves a large value to its place", () => {
    for (const value of [null, undefined, { type: "goal" }, [1, 2]])
      assert.match(describeFinding(found(value)), /^ {2}expected At most 1$/mu);
    assert.match(describeFinding(found("fast")), /received "fast"$/mu);
  });

  test("names the pass, the subject and the second where they are known", () => {
    const text: string = describeFinding({
      ...found(2),
      sources: [],
      iterations: [2, 0],
      location: { subject: "horse", filmTime: 1.5 },
    });
    assert.ok(
      text.startsWith(
        "error $.statements[1].speed in pass 2.0 for horse at 1.5 s: ",
      ),
    );
  });

  test("writes open, whole and empty choices", () => {
    const range = { kind: "range", minimum: 0, maximum: 1, unit: "m" } as const;
    for (const [feasible, expected] of [
      [range, "0 to 1 m"],
      [{ ...range, open: "both" }, "above 0 to below 1 m"],
      [{ ...range, maximum: null, unit: "", whole: true }, "0 to any, whole numbers only"],
      [{ kind: "alternatives", values: ["walk", "run"] }, "walk, run"],
      [{ kind: "alternatives", values: [] }, "no other value"],
    ] as const satisfies readonly (readonly [IAutoMovieErrorFeasible, string])[])
      assert.ok(
        describeFinding({ ...found(2), feasible }).endsWith(
          `\n  accepts ${expected}`,
        ),
      );
  });

  test("writes each cause below what it caused", () => {
    const text: string = describeFinding({
      ...found(2),
      causes: [{ ...found(3), causes: [found(4)] }],
    });
    assert.match(text, /^ {2}caused by error scene/mu);
    assert.match(text, /^ {4}caused by error scene/mu);
    assert.match(text, /^ {6}expected At most 1, received 4$/mu);
  });
});

function found(value: unknown): IAutoMovieCompilerFinding {
  return finding(
    "range",
    ["statements", 1, "speed"],
    [
      { file: "scene.ts", line: 4, column: 7 },
      { file: "cast.ts", line: 9, column: 1 },
    ],
    value,
    "At most 1",
    "It is too fast.",
    "Lower it.",
  );
}
