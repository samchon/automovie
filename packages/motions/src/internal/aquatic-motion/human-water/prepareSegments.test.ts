import { AutoMovieEngineMotionHydrodynamics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWater,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareSegments } from "./prepareSegments";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareSegments", () => {
  test("binds every positive-volume body segment with world centres and Archimedes buoyancy", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const density: number = 1025;
    const water: IAutoMovieMotionHumanWater = { surface: 10, density };
    const segments = prepareSegments(body, water);

    const expectedVolume: number = body.profile.segments.reduce(
      (sum: number, seg): number =>
        sum + Math.max(0, AutoMovieEngineMotionHydrodynamics.volume(seg)),
      0,
    );
    const totalVolume: number = segments.reduce(
      (sum: number, seg): number => sum + seg.volume,
      0,
    );
    assert.ok(segments.length > 0);
    assert.ok(nclose(totalVolume, expectedVolume, 1e-12));

    const restPose: IAutoMoviePose = {
      skeleton: body.skeleton.id,
      root: null,
      joints: [],
    };
    const bones: IAutoMovieResolvedBones =
      body.poseResolution.prepareBones().map(restPose);
    const totalBuoyancyY: number = segments.reduce((sum: number, seg): number => {
      const centre = seg.centreAt(bones);
      return sum + seg.resolve({ centre, velocity: { x: 0, y: 0, z: 0 } }).buoyancy.y;
    }, 0);
    // Fully submerged well below surface y = 10 m: F_b = rho * g * V.
    assert.ok(nclose(totalBuoyancyY, density * 9.80665 * totalVolume, 1e-3));

    // Above the water surface (y = -10 m), buoyancy vanishes completely.
    const drySegments = prepareSegments(body, { surface: -10, density });
    const dryBuoyancyY: number = drySegments.reduce((sum: number, seg): number => {
      const centre = seg.centreAt(bones);
      return sum + seg.resolve({ centre, velocity: { x: 0, y: 0, z: 0 } }).buoyancy.y;
    }, 0);
    assert.equal(dryBuoyancyY, 0);
  });
});
