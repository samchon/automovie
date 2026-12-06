import type { IAutoMovieMotionHumanLadder } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitLadderClimb } from "./admitLadderClimb";

function verticalLadder(
  z: number,
  width: number = 0.5,
  rungCount: number = 8,
  rungWidth: number = 0.45,
): IAutoMovieMotionHumanLadder.ILadder {
  const radius: number = 0.016;
  return {
    frame: {
      origin: { x: 0, y: 0, z },
      yaw: 0,
    },
    ahead: 0,
    width,
    count: rungCount,
    spacing: 0.3,
    radius,
    rungs: Array.from(
      { length: rungCount },
      (_, index: number): IAutoMovieMotionHumanLadder.IRung => ({
        id: `rung-${index + 1}`,
        width: rungWidth,
        radius,
        center: { x: 0, y: 0.3 * (index + 1), z },
        axis: { x: 1, y: 0, z: 0 },
        normal: { x: 0, y: 0, z: -1 },
        crown: { x: 0, y: radius, z: 0 },
      }),
    ),
  };
}

describe("admitLadderClimb", () => {
  test("admits a centered standing entry facing the rungs and selects the hand rung near shoulder height minus gripDrop", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const ladder = verticalLadder(0.22);

    const admitted = admitLadderClimb(context, ladder, 2);
    assert.ok(admitted.hands >= 3 && admitted.hands <= 6);
    assert.ok(admitted.lane.left > 0 && admitted.lane.right < 0);
    assert.equal(admitted.defaults.length, 3);
  });

  test("refuses misaligned yaw, distant toes, lateral rail offset, insufficient top rungs, or narrow rungs", async () => {
    const body = await humanFixtureBody("m-average");
    const baseLadder = verticalLadder(0.22);

    assert.throws(
      () => admitLadderClimb(motionActionContext(body, {}, { yaw: 120 }), baseLadder, 1),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis === "facing",
    );
    assert.throws(
      () => admitLadderClimb(motionActionContext(body, {}), verticalLadder(1.5), 1),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis === "toes",
    );
    assert.throws(
      () =>
        admitLadderClimb(
          motionActionContext(body, {}, { at: { x: 0.6, y: 0, z: 0 } }),
          baseLadder,
          1,
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis === "beside",
    );
    assert.throws(
      () => admitLadderClimb(motionActionContext(body, {}), verticalLadder(0.22, 0.5, 4), 3),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis === "rungs",
    );
    assert.throws(
      () =>
        admitLadderClimb(
          motionActionContext(body, {}),
          verticalLadder(0.22, 0.5, 8, 0.04),
          1,
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis.startsWith("rung-1."),
    );
  });
});
