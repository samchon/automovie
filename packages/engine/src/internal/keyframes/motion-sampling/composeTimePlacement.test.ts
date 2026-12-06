import type { IAutoMovieMotionTimePlacement } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { composeTimePlacement } from "./composeTimePlacement";

describe("composeTimePlacement", () => {
  test("places a second as the outer placement of the inner one", () => {
    const outer: IAutoMovieMotionTimePlacement = { offset: 10, scale: 2 };
    const inner: IAutoMovieMotionTimePlacement = { offset: 3, scale: -0.5 };
    const composed = composeTimePlacement(outer, inner);
    assert.deepEqual(composed, { offset: 16, scale: -1 });
    const place = ({ offset, scale }: IAutoMovieMotionTimePlacement, t: number): number =>
      offset + scale * t;
    for (const t of [-2, 0, 4])
      assert.equal(place(composed, t), place(outer, place(inner, t)));
  });
});
