import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareKneelLean } from "./prepareKneelLean";

describe("prepareKneelLean", () => {
  const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: { x: 0.1, y: 0.9, z: 0 },
    right: { x: -0.1, y: 0.9, z: 0 },
  };
  const below = (side: AutoMovieHumanSide, down: number, back: number): IAutoMovieVector3 => ({
    x: hips[side].x,
    y: hips[side].y - down,
    z: hips[side].z - back,
  });
  // The hip extends 30 degrees and the lean keeps 5 spare; the result is the
  // smooth maximum with zero, rounded over 2 degrees.
  const smooth = (x: number): number => (x + Math.sqrt(x * x + 4)) / 2;
  const close = (actual: number, expected: number): void =>
    assert.ok(Math.abs(actual - expected) <= 1e-9, `${actual} vs ${expected}`);

  test("barely tilts over two straight legs standing under the hips", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const leg: number = body.measure.thigh + body.measure.shank;
    const lean = prepareKneelLean(body, { x: 0, y: 0, z: 1 });
    // Each thigh 25 degrees short of its spared extension.
    close(lean(hips, { left: below("left", leg, 0), right: below("right", leg, 0) }), smooth(-25));
  });

  test("tilts by what a straight leg reaching behind takes past the spared extension", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const leg: number = body.measure.thigh + body.measure.shank;
    const lean = prepareKneelLean(body, { x: 0, y: 0, z: 1 });
    const half: number = leg * Math.SQRT1_2;
    const straight: IAutoMovieVector3 = below("right", leg, 0);
    // 45 degrees behind, 25 within range: 20 degrees.
    close(lean(hips, { left: below("left", half, half), right: straight }), smooth(20));
    // Either side reads alike, and a foot beyond the leg reads at its length.
    close(lean(hips, { left: below("left", leg, 0), right: below("right", half, half) }), smooth(20));
    close(lean(hips, { left: below("left", 2 * leg, 2 * leg), right: straight }), smooth(20));
  });

  test("reads a bent leg's thigh, not its line to the ankle", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const { thigh, shank } = body.measure;
    const lean = prepareKneelLean(body, { x: 0, y: 0, z: 1 });
    // An ankle level with the hip a thigh behind it: the line is 90 degrees
    // back, and the thigh turns forward of it by the knee triangle's angle
    // at the hip, whose sides are thigh, thigh and shank.
    const inside: number = (Math.acos(1 - (shank * shank) / (2 * thigh * thigh)) * 180) / Math.PI;
    close(
      lean(hips, { left: below("left", 0, thigh), right: below("right", thigh + shank, 0) }),
      smooth(90 - inside - 25),
    );
  });
});
