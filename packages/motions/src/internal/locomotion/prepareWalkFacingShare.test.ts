import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareWalkFacingShare } from "./prepareWalkFacingShare";

/** Rounding of a few products of sines and cosines, unitless. */
const ROUNDING: number = 1e-12;

describe("prepareWalkFacingShare", () => {
  async function share(): Promise<{
    body: IAutoMovieMotionHumanBody;
    entry: IAutoMovieMotionHumanEntryState;
    read: ReturnType<typeof prepareWalkFacingShare>;
  }> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const base = motionActionContext(body, {}).entry;
    const entry: IAutoMovieMotionHumanEntryState = {
      ...base,
      feet: {
        left: { ...base.feet.left, ankle: { x: 0.125, y: 0.08, z: 0 } },
        right: { ...base.feet.right, ankle: { x: -0.125, y: 0.08, z: 0 } },
      },
    };
    return { body, entry, read: prepareWalkFacingShare(body) };
  }
  const ahead = { to: { x: 0, y: 0, z: 4 } };

  test("keeps the whole speed walking the way it faces", async () => {
    const { entry, read } = await share();
    assert.ok(Math.abs(read(entry, ahead, { type: "yaw", yaw: 0 }, 0.8) - 1) <= ROUNDING);
  });

  test("keeps the backward share walking the way it turns its back on", async () => {
    // Backward walking at 1.58 against 1.99 m/s forward.
    const { entry, read } = await share();
    const backward: number = read(entry, ahead, { type: "yaw", yaw: 180 }, 0.8);
    assert.ok(Math.abs(backward - 1.58 / 1.99) <= ROUNDING);
  });

  test("keeps the feet's breadth over the longest step walking sideways", async () => {
    const { body, entry, read } = await share();
    const apart: number =
      Math.abs(body.rest[AutoMovieEngineBoneIndex.leftFoot]!.x) +
      Math.abs(body.rest[AutoMovieEngineBoneIndex.rightFoot]!.x);
    const sideways: number = read(entry, ahead, { type: "yaw", yaw: 90 }, 0.8);
    assert.ok(Math.abs(sideways - Math.min(1, apart / 0.8)) <= ROUNDING);
    // A side step never outruns the forward one.
    assert.ok(Math.abs(read(entry, ahead, { type: "yaw", yaw: 90 }, apart / 2) - 1) <= ROUNDING);
  });

  test("reads the facing toward a point from where the feet stand", async () => {
    const { entry, read } = await share();
    // Facing a point straight ahead is facing the way.
    const toward: number = read(
      entry,
      ahead,
      { type: "toward", toward: { x: 0, y: 0, z: 9 } },
      0.8,
    );
    assert.ok(Math.abs(toward - 1) <= ROUNDING);
  });

  test("keeps the whole speed for a way that starts where the feet stand", async () => {
    const { entry, read } = await share();
    assert.equal(read(entry, { to: { x: 0, y: 0, z: 0 } }, { type: "yaw", yaw: 90 }, 0.8), 1);
  });
});
