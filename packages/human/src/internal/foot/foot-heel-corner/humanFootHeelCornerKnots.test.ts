import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanFootFrameOf } from "../foot-frame/humanFootFrameOf";
import { HUMAN_FOOT_ACHILLES_HALF } from "./HUMAN_FOOT_ACHILLES_HALF";
import { HUMAN_FOOT_HEEL_CORNER_HALF } from "./HUMAN_FOOT_HEEL_CORNER_HALF";
import { humanFootHeelCornerKnots } from "./humanFootHeelCornerKnots";

describe("humanFootHeelCornerKnots", () => {
  test("tapers posterior heel width smoothly from plantar contact to Achilles apex", () => {
    const frame = humanFootFrameOf({ length: 242, breadth: 93, ankle: 68 });
    const medial = humanFootHeelCornerKnots(frame, -1);
    const lateral = humanFootHeelCornerKnots(frame, 1);
    assert.equal(medial.length, lateral.length);
    const widths: number[] = medial.map((m, i): number =>
      Math.hypot(
        lateral[i]![0] - m[0],
        lateral[i]![1] - m[1],
        lateral[i]![2] - m[2],
      ),
    );
    // Floor contact end matches 2 * HUMAN_FOOT_HEEL_CORNER_HALF * B; rear apex matches 2 * HUMAN_FOOT_ACHILLES_HALF * B.
    assert.ok(
      Math.abs(widths[0]! - 2 * HUMAN_FOOT_HEEL_CORNER_HALF * frame.B) < 1e-6,
      `floor width=${widths[0]}`,
    );
    assert.ok(
      Math.abs(widths.at(-1)! - 2 * HUMAN_FOOT_ACHILLES_HALF * frame.B) < 1e-6,
      `apex width=${widths.at(-1)}`,
    );
    for (let i: number = 1; i < widths.length; ++i)
      assert.ok(
        widths[i]! < widths[i - 1]!,
        `width must decrease monotonically: ${widths[i]} vs ${widths[i - 1]}`,
      );
  });
});
