import type { IAutoMovieMotionHumanTiming } from "@automovie/interface";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { admitSpan } from "./admitSpan";

test("tags each saved span form by the field only it carries", () => {
  const rows: [IAutoMovieMotionHumanTiming.Span, unknown][] = [
    ["beat", { type: "pause", pause: "beat" }],
    [{ pause: "beat", scale: 2 }, { type: "scaledPause", pause: "beat", scale: 2 }],
    [{ distance: 1.5 }, { type: "travel", distance: 1.5 }],
    [{ distance: 1.5, width: 0.2 }, { type: "travel", distance: 1.5, width: 0.2 }],
  ];
  for (const [input, expected] of rows) assert.deepEqual(admitSpan(input), expected);
});

test("passes an already tagged span through unchanged", () => {
  const tagged = { type: "travel", distance: 2 } as IAutoMovieMotionHumanTiming.Span;
  assert.equal(admitSpan(tagged), tagged);
});
