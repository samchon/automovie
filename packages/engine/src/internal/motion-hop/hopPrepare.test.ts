import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionHop } from "../../motion/AutoMovieEngineMotionHop";
import { hopPrepare } from "./hopPrepare";

describe("hopPrepare", () => {
  test("refuses an unbounded leg at the height check after one terrain read", () => {
    let reads: number = 0;
    const props: AutoMovieEngineMotionHop.IProps = {
      mass: 2,
      stiffness: 20,
      leg: Number.POSITIVE_INFINITY,
      apex: 0.5,
      distance: 0,
      count: 1,
      origin: { x: 2, y: 9, z: 5 },
      direction: { x: 1, y: 0, z: 0 },
      ground: (x: number, z: number): number => {
        ++reads;
        return z - x;
      },
    };
    const refused: ReturnType<typeof hopPrepare> = hopPrepare(props);
    assert.equal(reads, 1);
    assert.ok(!refused.success);
    assert.equal(refused.type, "range");
    assert.equal(refused.axis, "height");
    assert.equal(refused.value, Number.POSITIVE_INFINITY);
  });
});
