import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareResolveHumanTrunk } from "../trunk-pose/prepareResolveHumanTrunk";
import { prepareHumanPlacedShoulders } from "./prepareHumanPlacedShoulders";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanPlacedShoulders", () => {
  test("returns the exact midpoint of the left and right shoulder joints and translates rigidly with root", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
    const readShoulders = prepareHumanPlacedShoulders(body);
    const trunk = prepareResolveHumanTrunk(body, ["leftUpperArm", "rightUpperArm"]);

    const bones = trunk(standing);
    const expectedMid = AutoMovieCoreVector3.scale(
      AutoMovieCoreVector3.add(
        bones[AutoMovieCoreBoneIndex.leftUpperArm]!.worldPosition,
        bones[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition,
      ),
      0.5,
    );
    const mid = readShoulders(standing);
    assert.ok(vclose(mid, expectedMid, 1e-12));

    const shift = { x: 1.5, y: 0.4, z: -2.2 };
    const shifted = readShoulders({
      ...standing,
      root: AutoMovieCoreVector3.add(standing.root, shift),
    });
    assert.ok(vclose(shifted, AutoMovieCoreVector3.add(mid, shift), 1e-12));
  });
});
