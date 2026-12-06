import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameHumerus } from "./humanSegmentFrameHumerus";

const near = (a: IAutoMovieHumanSegmentFrame, b: IAutoMovieHumanSegmentFrame): boolean =>
  [a.origin, ...a.axes].every((v, i: number): boolean =>
    v.every((x: number, k: number): boolean => Math.abs(x - [b.origin, ...b.axes][i]![k]!) <= 1e-12),
  );

describe("humanSegmentFrameHumerus", () => {
  test("runs Y from the epicondyles' midpoint to GH and X along the GH-EL-EM plane's normal", () => {
    // GH above the elbow; EL at z = 1 and EM at z = 5 straddle the midpoint (2, 1, 3).
    const gh: [number, number, number] = [2, 5, 3];
    assert.ok(
      near(humanSegmentFrameHumerus(gh, [2, 1, 1], [2, 1, 5]), {
        origin: gh,
        axes: [[-1, 0, 0], [0, 1, 0], [0, 0, -1]],
      }),
    );
  });

  test("turns X with the epicondyles when they swap sides", () => {
    const frame: IAutoMovieHumanSegmentFrame = humanSegmentFrameHumerus([2, 5, 3], [2, 1, 5], [2, 1, 1]);
    assert.ok(Math.abs(frame.axes[0][0] - 1) <= 1e-12);
  });
});
