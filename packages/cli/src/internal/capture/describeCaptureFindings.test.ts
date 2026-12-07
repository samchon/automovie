import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { describeCaptureFindings } from "./describeCaptureFindings";

describe("describeCaptureFindings", () => {
  test("names each side that lacks diagnostics when the findings were not compared", () => {
    assert.deepEqual(describeCaptureFindings({ success: false, lacking: ["earlier"] }), [
      "findings not compared: no diagnostics in the earlier round",
    ]);
    assert.deepEqual(describeCaptureFindings({ success: false, lacking: ["earlier", "current"] }), [
      "findings not compared: no diagnostics in the earlier round or this capture",
    ]);
  });

  test("prints the outcome, then fixed, new, worse and unmatched findings, and no unchanged or better one", () => {
    const identity = (
      key: string,
    ): { category: "error"; check: string; code: string; key: string; scope: string } => ({
      category: "error",
      check: "reach",
      code: "far",
      key,
      scope: "hero",
    });
    assert.deepEqual(
      describeCaptureFindings({
        success: true,
        outcome: "worse",
        entries: [
          { ...identity("a"), state: "fixed" },
          { ...identity("b"), state: "new" },
          { ...identity("c"), state: "carried", change: "worse" },
          { ...identity("d"), state: "carried", change: "better" },
          { ...identity("e"), state: "carried", change: "same" },
          { ...identity("f"), state: "unmatched", cause: "not-sampled" },
        ],
      }),
      [
        "findings worse",
        "fixed error reach far a in hero",
        "new error reach far b in hero",
        "worse error reach far c in hero",
        "unmatched error reach far f in hero: not-sampled",
      ],
    );
  });
});
