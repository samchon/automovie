import { nclose } from "@automovie/config";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieMotionHumanArmGeometry, IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { armTrajectoryReading as fixture } from "../../test/motions/armTrajectoryReading";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import type { IContext } from "../human-arm-trajectory-model/IContext";
import type { ILocated } from "./ILocated";
import { prepareLocated } from "./prepareLocated";

test("places only the selected shape of a moving contact in flattened profile order", async (): Promise<void> => {
  const left: IAutoMovieMotionHumanArmGeometry.ISetup =
    fixture.setup(await humanFixtureBody("m-average"), "left");
  const right: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(left.body, "right");
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(right, 0, [], 1 / 8);
  const hand: IAutoMovieMotionHumanArmGeometry.IFrameCollider = frame.colliders[0]!;
  const unused: IAutoMovieMotionHumanArmGeometry.IFrameCollider = {
    ...hand,
    get pose(): typeof hand.pose {
      throw new Error("Unrelated collider placement");
    },
  };
  const carried: IAutoMovieMotionHumanArmGeometry.IFrame = {
    ...frame,
    colliders: [
      unused, { ...hand, shapes: [] },
      { ...hand, shapes: [fixture.sphere(1 / 4), hand.shapes[0]!] },
    ],
  };
  const context: IContext = fixture.context(
    [left, right], [[fixture.frame(left, 0, [])], [carried]], [0], true,
  );
  context.touched[0]![0] = 2;
  const read: ReturnType<ReturnType<typeof prepareLocated>> = prepareLocated(context, 0)(0, {
    point: fixture.point(0), contact: fixture.point(0), disc: 0,
    on: { arm: 1, owner: "hand", point: fixture.point(1 / 8), normal: fixture.point(1) },
  });
  const identity: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity();
  for (const sign of [1, -1]) {
    const at: ILocated = read((arm: number): IAutoMovieMotionHumanArmGeometry.IPlaced => {
      assert.equal(arm, 1);
      return {
        shoulder: fixture.point(0), elbow: fixture.point(0), wrist: fixture.point(sign),
        upper: identity, lower: identity, probes: [],
        hand: sign === 1 ? identity : { x: 0, y: 0, z: 1, w: 0 },
      };
    });
    // The half turn reverses the x-axis. All positions are dyadic.
    assert.equal(at.shape?.shape, hand.shapes[0]);
    assert.ok(nclose(at.point.x, sign * 9 / 8, 0));
    assert.ok(nclose(at.normal!.x, sign, 0));
    assert.ok(nclose(at.gap(fixture.point(sign * 5 / 4)), 1 / 8, 0));
  }
});
