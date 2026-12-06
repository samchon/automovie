import type { IAutoMovieMark, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { markSlip } from "./markSlip";

test("markSlip draws each planted contact as a segment from its plant to where it is", (): void => {
  function foot(at: IAutoMovieVector3, limit: number) {
    return {
      path: "hero/leftFoot",
      planted: { x: 0, y: 0, z: 0 },
      at,
      limit,
    };
  }

  // 1.
  assert.deepEqual(
    markSlip([foot({ x: 0.03, y: 0, z: 0 }, 0.02)]).map(
      (mark: IAutoMovieMark) => [
        mark.path,
        mark.kind,
        mark.flagged,
        mark.shape,
      ],
    ),
    [
      [
        "hero/leftFoot/slip",
        "slip",
        true,
        { type: "segments", points: [0, 0, 0, 0.03, 0, 0] },
      ],
    ],
    "flagged slip",
  );

  // 2.
  assert.deepEqual(
    [
      markSlip([foot({ x: 0.03, y: 0, z: 0 }, 0.05)])[0]!.flagged,
      markSlip([foot({ x: 0, y: 0.1, z: 0 }, 0.02)]).length,
    ],
    [false, 0],
    "unflagged and risen",
  );

  // 3.
  assert.throws(
    (): void => {
    markSlip([foot({ x: 0.03, y: 0, z: 0 }, -1)]);
  },
    (): boolean => true,
    "negative limit",
  );
});
