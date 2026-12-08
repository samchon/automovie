import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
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
    const expectedMid = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
        bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
      ),
      0.5,
    );
    const mid = readShoulders(standing);
    assert.ok(vclose(mid, expectedMid, 1e-12));

    const shift = { x: 1.5, y: 0.4, z: -2.2 };
    const shifted = readShoulders({
      ...standing,
      root: AutoMovieEngineVector3.add(standing.root, shift),
    });
    assert.ok(vclose(shifted, AutoMovieEngineVector3.add(mid, shift), 1e-12));
  });
});
