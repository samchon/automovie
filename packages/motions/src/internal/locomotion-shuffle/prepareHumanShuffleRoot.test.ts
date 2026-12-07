import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { prepareHumanLegTrack } from "../prepared-tracks/prepareHumanLegTrack";
import type { IHumanShuffle } from "./IHumanShuffle";
import { prepareHumanShuffleRoot } from "./prepareHumanShuffleRoot";

describe("prepareHumanShuffleRoot", () => {
  test("carries the pelvis horizontally with the ankle midpoint and refuses steps beyond hip reach", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const left = ctx.entry.feet.left;
    const right = ctx.entry.feet.right;

    const shuffle: IHumanShuffle = {
      entry: { left, right },
      yaw: 0,
      count: 1,
      travel: { x: 0.2, y: 0, z: 0 },
      turn: 0,
      swap: false,
      bearing: false,
      first: "left",
      drag: false,
      clearance: 0.03,
      lift: 0,
      land: 0.3,
      span: 0.6,
      end: 0.6,
    };

    const leftLeg = prepareHumanLegTrack(ctx, {
      side: "left",
      start: 0,
      end: 0.6,
      keys: [
        { type: "stop", time: 0, ankle: left.ankle, rotation: left.rotation },
        {
          type: "stop",
          time: 0.6,
          ankle: { ...left.ankle, x: left.ankle.x + 0.2 },
          rotation: left.rotation,
        },
      ],
    });
    const rightLeg = prepareHumanLegTrack(ctx, {
      side: "right",
      start: 0,
      end: 0.6,
      keys: [
        { type: "stop", time: 0, ankle: right.ankle, rotation: right.rotation },
        {
          type: "stop",
          time: 0.6,
          ankle: { ...right.ankle, x: right.ankle.x + 0.2 },
          rotation: right.rotation,
        },
      ],
    });

    const root = prepareHumanShuffleRoot(
      ctx,
      shuffle,
      [leftLeg, rightLeg],
      [
        { side: "left", windows: [{ start: 0, end: 0.3 }] },
        { side: "right", windows: [{ start: 0.3, end: 0.6 }] },
      ],
    );
    const readPos = prepareReadPreparedVector(root.position);
    assert.ok(nclose(readPos(0.6).x - readPos(0).x, 0.2, 1e-9));

    const impossibleRight = prepareHumanLegTrack(ctx, {
      side: "right",
      start: 0,
      end: 0.6,
      keys: [
        { type: "stop", time: 0, ankle: right.ankle, rotation: right.rotation },
        {
          type: "stop",
          time: 0.6,
          ankle: { ...right.ankle, x: right.ankle.x + 5.0 },
          rotation: right.rotation,
        },
      ],
    });
    assert.throws(
      () =>
        prepareHumanShuffleRoot(
          ctx,
          shuffle,
          [leftLeg, impossibleRight],
          [
            { side: "left", windows: [{ start: 0, end: 0.3 }] },
            { side: "right", windows: [{ start: 0.3, end: 0.6 }] },
          ],
        ),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "travel",
    );
  });
});
