import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IKneelFootKey } from "./IKneelFootKey";
import type { IKneelKey } from "./IKneelKey";
import type { IPhase } from "./prepare-kneel-phases/IPhase";
import { prepareKneelFoot } from "./prepareKneelFoot";
import { prepareKneelPhases } from "./prepareKneelPhases";

describe("prepareKneelPhases", () => {
  const foot = (x: number, z: number, pitch: number): IKneelFootKey => ({
    at: { x, y: 0, z },
    heading: 0,
    pitch,
    toes: 0,
    planted: true,
  });
  // Five keys, the fourth's root sitting back over a knee pivot at the origin.
  const keys: IKneelKey[] = [0, 1, 2, 3, 4].map(
    (i: number): IKneelKey => ({
      root: { x: 0, y: 0.9 - 0.1 * i, z: i === 4 ? -0.3 : 0 },
      feet: {
        left: foot(0.1, 0.2 * i, -10 * i),
        right: foot(-0.1, 0, 0),
      },
    }),
  );
  const pivot: IAutoMovieVector3 = { x: 0, y: 0.1, z: 0 };
  const pairs = [
    { from: 0, to: 1 },
    { from: 1, to: 2 },
    { from: 2, to: 3 },
    { from: 3, to: 3 },
    { from: 3, to: 4 },
    { from: 4, to: 3 },
  ];

  test("leaves the solved stance roots unset and lines or arcs the rest", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const sitting: IPhase[] = prepareKneelPhases(body, keys, pairs, 0.05, pivot, true);
    const kneeling: IPhase[] = prepareKneelPhases(body, keys, pairs, 0.05, pivot, false);
    assert.deepEqual(
      sitting.map((phase: IPhase): boolean => phase.root === undefined),
      [true, true, false, false, false, false],
    );
    const radius = (at: IAutoMovieVector3): number =>
      Math.hypot(at.x - pivot.x, at.y - pivot.y, at.z - pivot.z);
    const lerp = (a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      z: (a.z + b.z) / 2,
    });
    // Between keys two and three, and holding three, the root goes straight.
    for (const [index, phase] of [sitting[2]!, sitting[3]!].entries()) {
      const pair = pairs[2 + index]!;
      const mid: IAutoMovieVector3 = phase.root!(0.5);
      const expected: IAutoMovieVector3 = lerp(keys[pair.from]!.root, keys[pair.to]!.root);
      assert.ok(Math.hypot(mid.x - expected.x, mid.y - expected.y, mid.z - expected.z) <= 1e-12);
    }
    // Into or out of the seated-back key the root turns about the pivot.
    for (const phase of [sitting[4]!, sitting[5]!]) {
      const ends: number[] = [radius(phase.root!(0)), radius(phase.root!(1))];
      const mid: number = radius(phase.root!(0.5));
      assert.ok(mid > Math.min(...ends) - 1e-12 && mid < Math.max(...ends) + 1e-12);
      const straight: IAutoMovieVector3 = lerp(phase.root!(0), phase.root!(1));
      assert.ok(radius(straight) < mid);
    }
    // Without a sit back, the same phases go straight.
    const mid: IAutoMovieVector3 = kneeling[4]!.root!(0.5);
    const expected: IAutoMovieVector3 = lerp(keys[3]!.root, keys[4]!.root);
    assert.ok(Math.hypot(mid.x - expected.x, mid.y - expected.y, mid.z - expected.z) <= 1e-12);
  });

  test("gives each foot its own reader between the phase's keys", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const phases: IPhase[] = prepareKneelPhases(body, keys, pairs, 0.05, pivot, true);
    for (const [index, pair] of pairs.entries())
      for (const side of ["left", "right"] as const)
        assert.deepEqual(
          phases[index]!.feet[side](0.4, 0.4),
          prepareKneelFoot(
            body,
            side,
            keys[pair.from]!.feet[side],
            keys[pair.to]!.feet[side],
            0.05,
          )(0.4, 0.4),
        );
  });
});
