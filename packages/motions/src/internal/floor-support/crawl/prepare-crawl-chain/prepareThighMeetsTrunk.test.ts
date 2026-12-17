import { AutoMovieCoreBoneIndex, AutoMovieCoreFilmTolerance, AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBones, IAutoMovieVector3 } from "@automovie/interface";

import { armTrajectoryReading } from "../../../test/motions/armTrajectoryReading";
import { humanFixtureBody } from "../../../test/motions/humanFixtureBody";
import { preparePoseBones } from "../../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../body-kinematics/prepareResolveHumanPosture";
import { CRAWL_CHAIN_MEASURED } from "../CRAWL_CHAIN_MEASURED";
import { CRAWL_CHAIN_RESOLUTION } from "../CRAWL_CHAIN_RESOLUTION";
import { prepareCrawlTrunkPosture } from "../prepareCrawlTrunkPosture";
import { prepareThighMeetsTrunk } from "./prepareThighMeetsTrunk";

describe("prepareThighMeetsTrunk", () => {
  async function meets() {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const upright: IAutoMovieResolvedBones = preparePoseBones(body, CRAWL_CHAIN_MEASURED)(
      prepareResolveHumanPosture(body)(prepareCrawlTrunkPosture(body, 0)(0, 0, 0, 0)).pose,
    );
    return prepareThighMeetsTrunk(body, upright, { x: 0, y: 0, z: 1 });
  }

  test("grants a flexion that leaves the thigh clear of the trunk unchanged", async () => {
    const meet = await meets();
    for (const side of ["left", "right"] as const) assert.equal(meet(side)(30), 30, side);
  });

  test("stops a deep flexion where the thigh meets the trunk, a limit that is itself granted", async () => {
    const meet = await meets();
    for (const side of ["left", "right"] as const) {
      const limit: number = meet(side)(170);
      assert.ok(limit > 30 && limit < 170, `${side}: ${limit}`);
      assert.equal(meet(side)(limit), limit, side);
    }
  });

  test("meets the trunk at the same flexion on both sides of a symmetric body", async () => {
    const meet = await meets();
    assert.ok(Math.abs(meet("left")(170) - meet("right")(170)) <= 2 * CRAWL_CHAIN_RESOLUTION);
  });
});

test("the thigh stops at a small obstacle even when the full fold clears it", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const upright = preparePoseBones(body, CRAWL_CHAIN_MEASURED)(
    prepareResolveHumanPosture(body)(prepareCrawlTrunkPosture(body, 0)(0, 0, 0, 0)).pose,
  );
  const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const leg = upright[AutoMovieCoreBoneIndex.leftUpperLeg]!;
  const shin = upright[AutoMovieCoreBoneIndex.leftLowerLeg]!;
  const trunk = upright[AutoMovieCoreBoneIndex.spine]!;
  const down = AutoMovieCoreVector3.normalize(AutoMovieCoreVector3.subtract(shin.worldPosition, leg.worldPosition));
  const axis = AutoMovieCoreVector3.normalize(AutoMovieCoreVector3.cross(down, forward));
  const radius: number = 1 / 32;
  const length: number = 1 / 4;
  const shapes = [armTrajectoryReading.sphere(radius)];
  const rotation = AutoMovieCoreQuaternion.identity();
  function limit(side: number): number {
    const target = AutoMovieCoreVector3.add(leg.worldPosition, AutoMovieCoreVector3.add(
      AutoMovieCoreVector3.scale(AutoMovieCoreVector3.cross(axis, down), length),
      AutoMovieCoreVector3.scale(axis, side),
    ));
    const colliders: IAutoMovieMotionHumanBody["colliders"] = {
      bones: ["leftUpperLeg", "spine"],
      segments: [
        {
          bone: "leftUpperLeg", shapes, rotation,
          offset: AutoMovieCoreQuaternion.rotateVector(
            AutoMovieCoreQuaternion.inverse(leg.worldRotation),
            AutoMovieCoreVector3.scale(down, length),
          ),
        },
        {
          bone: "spine", shapes, rotation,
          offset: AutoMovieCoreQuaternion.rotateVector(
            AutoMovieCoreQuaternion.inverse(trunk.worldRotation),
            AutoMovieCoreVector3.subtract(target, trunk.worldPosition),
          ),
        },
      ],
    };
    return prepareThighMeetsTrunk({ ...body, colliders }, upright, forward)("left")(170);
  }
  // At contact the chord to the point at 90 degrees is the sum of the
  // two radii minus permitted compression. The returned side must be safe.
  const expected: number = 90 - 360 / Math.PI *
    Math.asin((2 * radius - AutoMovieCoreFilmTolerance.SELF) / (2 * length));
  const first: number = limit(0);
  assert.ok(first <= expected && expected - first <= CRAWL_CHAIN_RESOLUTION);
  assert.equal(limit(3 * radius), 170);
});
