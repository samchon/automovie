import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameForearm } from "./humanSegmentFrameForearm";

const near = (a: IAutoMovieHumanSegmentFrame, b: IAutoMovieHumanSegmentFrame): boolean =>
  [a.origin, ...a.axes].every((v, i: number): boolean =>
    v.every((x: number, k: number): boolean => Math.abs(x - [b.origin, ...b.axes][i]![k]!) <= 1e-12),
  );

describe("humanSegmentFrameForearm", () => {
  test("runs Y from US to the epicondyles' midpoint, X along the US-RS-E normal, origin at the elbow", () => {
    // US (2, -3, 3) under the midpoint (2, 1, 3); RS at z = 5 lateral of US.
    const elbow: [number, number, number] = [2, 1, 3];
    assert.ok(
      near(humanSegmentFrameForearm(elbow, [2, -3, 3], [2, -3, 5], [2, 1, 1], [2, 1, 5]), {
        origin: elbow,
        axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
      }),
    );
  });

  test("keeps the elbow as origin wherever US lies", () => {
    const frame: IAutoMovieHumanSegmentFrame = humanSegmentFrameForearm([9, 9, 9], [2, -3, 3], [2, -3, 5], [2, 1, 1], [2, 1, 5]);
    assert.deepEqual(frame.origin, [9, 9, 9]);
  });
});
