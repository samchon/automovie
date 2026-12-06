import type { IAutoMovieMotionHumanFormation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { rear } from "./rear";

const spacing = { lateral: 1, depth: 1 };
const frame = { kind: "fixed" as const, at: { x: 0, y: 0, z: 0 }, heading: 0 };

describe("rear", () => {
  test("gives each block's deepest rank: a full line's last, a short line's partial rank, a single rank 0", () => {
    const formation: IAutoMovieMotionHumanFormation = {
      frame,
      blocks: [
        { layout: { kind: "line", ranks: 3, files: 2, spacing }, count: 6 },
        { layout: { kind: "line", ranks: 3, files: 2, spacing }, count: 3 },
        { layout: { kind: "line", ranks: 3, files: 4, spacing }, count: 4 },
      ],
    };
    assert.deepEqual([0, 1, 2].map((block: number) => rear(formation, block)), [2, 1, 0]);
  });
});
