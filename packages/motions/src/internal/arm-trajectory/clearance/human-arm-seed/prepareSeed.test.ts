import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanArmClearance, IAutoMovieMotionHumanBody, IAutoMoviePose } from "@automovie/interface";
import type { IHumanArmTrajectoryContextProblem } from "../../kinematics/IHumanArmTrajectoryContextProblem";
import { prepareHumanArmTrajectoryContext } from "../../prepareHumanArmTrajectoryContext";
import { humanFixtureBody } from "../../../test/motions/humanFixtureBody";
import type { IContext as IHumanArmTrajectoryModelContext } from "../../human-arm-trajectory-model/IContext";
import type { IHolds as IHumanArmSeedHolds } from "./IHolds";
import { prepareSeed as humanArmSeedPrepareSeed } from "./prepareSeed";

/**
 * The seed sets both fixed ends and turns RRT's timed state at each free
 * knot into nine coordinates per arm.
 *
 * Scenarios:
 *
 * 1. One free waypoint between the entry and a fixed return. Its final
 *    coordinate is the locked wrist twist, exactly zero along the route.
 * 2. The entry, pinned waypoint and exit keep all their coordinates.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines reconstruction of an arm's timed free state and preservation of fixed positions and locked twist.
 * @evidence contracts/development/testing.md#behavioral-verification Builds a timed path with entry, pinned waypoint, free waypoint and return and reads its nine coordinates per arm.
 * @evidence contracts/development/testing.md#independent-expectations Authored fixed coordinates are exact at all anchors and the last wrist coordinate stays zero through the independent free route.
 */
describe("prepareSeed", () => {
  test("fixes both ends and turns each free knot's timed state into nine coordinates per arm", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const pose: IAutoMoviePose = {
      skeleton: body.skeleton.id,
      root: null,
      joints: [],
    };
    const rest: IAutoMovieMotionHumanArmClearance.IArm = {
      upper: [0, 0, 0],
      lower: [0, 0, 0],
      hand: [0, 0, 0],
    };
    const base: IHumanArmTrajectoryContextProblem["bases"][number] = {
      pose,
      others: [],
    };
    const c: IHumanArmTrajectoryModelContext = prepareHumanArmTrajectoryContext(
      body,
      ["right"],
    )({
      body,
      times: [0, 1, 2, 3],
      bases: [base, base, base, base],
      arms: [{ side: "right", rest, sites: [] }],
    });
    const held: number[] = [...c.rest[0]!];
    const pinned: IHumanArmSeedHolds = [undefined, undefined, [held]];
    const [entry, free, hold, exit]: number[][] = humanArmSeedPrepareSeed(
      c,
      c,
    )(pinned)[0]!;
    assert.deepStrictEqual(free!.length, held.length, "all arm coordinates retained");
    assert.deepStrictEqual(free![8], held[8], "the locked wrist twist");
    assert.deepStrictEqual([entry, hold, exit], [c.rest[0]!, held, c.back[0]!], "the anchors");
  });
});
