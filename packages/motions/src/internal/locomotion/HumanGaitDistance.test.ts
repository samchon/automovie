import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGait,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HumanGaitDistance } from "./HumanGaitDistance";

/** A walk whose feet stand either side of the origin, to `to` through `via`. */
function walk(
  to: IAutoMovieVector3,
  via?: IAutoMovieVector3[],
): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGait.IParams> {
  return {
    entry: {
      feet: {
        left: { ankle: { x: 0.1, y: 0.08, z: 0 } },
        right: { ankle: { x: -0.1, y: 0.08, z: 0 } },
      },
    },
    params: { to, ...(via === undefined ? {} : { via }) },
  } as unknown as IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGait.IParams>;
}

describe("HumanGaitDistance", () => {
  test("measures a straight way on the floor, ignoring height", () => {
    assert.equal(HumanGaitDistance(walk({ x: 3, y: 2, z: 4 })), 5);
  });

  test("adds each stretch through the waypoints", () => {
    // 3-4-5 to the waypoint, then 6-8-10 on to the end.
    const length: number = HumanGaitDistance(
      walk({ x: 9, y: 0, z: 12 }, [{ x: 3, y: 0, z: 4 }]),
    );
    assert.equal(length, 15);
  });

  test("measures nothing for a way that ends where the feet stand", () => {
    assert.equal(HumanGaitDistance(walk({ x: 0, y: 0, z: 0 })), 0);
  });
});
