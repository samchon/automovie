import type { IAutoMovieVideoEncodingError } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { describeRenderFailure } from "./describeRenderFailure";

describe("describeRenderFailure", () => {
  const errors: IAutoMovieVideoEncodingError[] = Array.from(
    { length: 25 },
    (_: unknown, index: number): IAutoMovieVideoEncodingError => ({
      domain: "video-encoding",
      kind: "delivery",
      severity: "error",
      path: "audit",
      value: index,
      expected: "No blocking finding.",
      reason: `finding ${index}`,
      fix: "Correct it.",
    }),
  );
  const count = (text: string): number => text.match(/finding \d+$/gmu)!.length;

  test("cuts a long list only where the report holds the rest", () => {
    const cut: string = describeRenderFailure(errors, "out/render-report.json");
    assert.equal(count(cut), 20);
    assert.ok(
      cut.endsWith("5 more findings in the report:\nout/render-report.json\n"),
    );
    assert.equal(count(describeRenderFailure(errors, null)), 25);
    const whole: string = describeRenderFailure(errors.slice(5), "report.json");
    assert.equal(count(whole), 20);
    assert.doesNotMatch(whole, /more/u);
  });
});
