import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HumanGaitMiddle } from "./HumanGaitMiddle";

/** A context whose feet stand at the given ankles; nothing else is read. */
function standing(
  left: { x: number; y: number; z: number },
  right: { x: number; y: number; z: number },
): IAutoMovieMotionHumanActionContext<object> {
  return {
    entry: { feet: { left: { ankle: left }, right: { ankle: right } } },
  } as unknown as IAutoMovieMotionHumanActionContext<object>;
}

describe("HumanGaitMiddle", () => {
  test("puts the start on the floor midway between the ankles", () => {
    const middle = HumanGaitMiddle(
      standing({ x: 0.25, y: 0.08, z: 1 }, { x: -0.75, y: 0.09, z: 2 }),
    );
    assert.deepEqual(middle, { x: -0.25, y: 0, z: 1.5 });
  });
});
