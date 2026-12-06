import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { HumanGaitMiddle } from "./HumanGaitMiddle";

describe("HumanGaitMiddle", async () => {
  const base = motionActionContext(await humanFixtureBody("m-average"), {});

  function standing(
    left: { x: number; y: number; z: number },
    right: { x: number; y: number; z: number },
  ): IAutoMovieMotionHumanActionContext<object> {
    return {
      ...base,
      entry: {
        ...base.entry,
        feet: {
          left: { ...base.entry.feet.left, ankle: left },
          right: { ...base.entry.feet.right, ankle: right },
        },
      },
    };
  }

  test("puts the start on the floor midway between the ankles", () => {
    const middle = HumanGaitMiddle(
      standing({ x: 0.25, y: 0.08, z: 1 }, { x: -0.75, y: 0.09, z: 2 }),
    );
    assert.deepEqual(middle, { x: -0.25, y: 0, z: 1.5 });
  });
});
