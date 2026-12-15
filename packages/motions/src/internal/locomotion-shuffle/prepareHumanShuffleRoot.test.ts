import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";

import { AutoMovieCoreQuaternion } from "@automovie/core";

import { prepareReadPreparedRotation } from "../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { prepareHumanLegTrack } from "../prepared-tracks/prepareHumanLegTrack";
import type { IHumanShuffle } from "./IHumanShuffle";
import { prepareHumanShuffleRoot } from "./prepareHumanShuffleRoot";
import { requireMotionValue } from "../test/motions/requireMotionValue";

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

    const root: NonNullable<ReturnType<typeof prepareHumanShuffleRoot>["value"]> = requireMotionValue(prepareHumanShuffleRoot(
      ctx,
      shuffle,
      [leftLeg, rightLeg],
      [
        { side: "left", windows: [{ start: 0, end: 0.3 }] },
        { side: "right", windows: [{ start: 0.3, end: 0.6 }] },
      ],
    ));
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
    const impossible: ReturnType<typeof prepareHumanShuffleRoot> = prepareHumanShuffleRoot(
      ctx,
      shuffle,
      [leftLeg, impossibleRight],
      [
        { side: "left", windows: [{ start: 0, end: 0.3 }] },
        { side: "right", windows: [{ start: 0.3, end: 0.6 }] },
      ],
    );
    assert.equal(impossible.success, false);
    assert.equal(impossible.value, null);
    assert.equal(impossible.errors[0]?.axis, "travel");
  });

  /**
   * A step's turn plays its whole angle on the minimum-jerk share (Flash and
   * Hogan 1985), `10u³ - 15u⁴ + 6u⁵`, even where it reaches a whole turn or
   * more and its end heading repeats its start.
   */
  test.each([360, 450, -360])("turns the pelvis through a %s degree step on its minimum-jerk share", async (turn: number) => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const left = ctx.entry.feet.left;
    const right = ctx.entry.feet.right;
    const shuffle: IHumanShuffle = {
      entry: { left, right },
      yaw: 0,
      count: 1,
      travel: { x: 0, y: 0, z: 0 },
      turn,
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
    const planted = (side: "left" | "right") => prepareHumanLegTrack(ctx, {
      side,
      start: 0,
      end: 0.6,
      keys: [
        { type: "stop", time: 0, ankle: ctx.entry.feet[side].ankle, rotation: ctx.entry.feet[side].rotation },
        { type: "stop", time: 0.6, ankle: ctx.entry.feet[side].ankle, rotation: ctx.entry.feet[side].rotation },
      ],
    });
    const root: NonNullable<ReturnType<typeof prepareHumanShuffleRoot>["value"]> = requireMotionValue(prepareHumanShuffleRoot(
      ctx,
      shuffle,
      [planted("left"), planted("right")],
      [
        { side: "left", windows: [{ start: 0, end: 0.3 }] },
        { side: "right", windows: [{ start: 0.3, end: 0.6 }] },
      ],
    ));
    const heading = prepareReadPreparedRotation(root.rotation);
    for (let i: number = 1; i < 12; ++i) {
      const u: number = i / 12;
      const expected: number = (turn * (10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5) * Math.PI) / 180;
      const forward = AutoMovieCoreQuaternion.rotateVector(heading(0.6 * u), { x: 0, y: 0, z: 1 });
      const miss: number = Math.hypot(forward.x - Math.sin(expected), forward.z - Math.cos(expected));
      assert.ok(miss <= 1e-9, `${turn} degrees at ${u}: ${JSON.stringify(forward)} misses the heading by ${miss}`);
    }
  });
});
