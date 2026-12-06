import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { FLAT } from "./FLAT";
import { prepareCrawlArmPosture } from "./prepareCrawlArmPosture";

describe("prepareCrawlArmPosture", () => {
  const held: Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles> = {
    left: { upper: [10, 20, 0], lower: [30, 0, 0], hand: [0, 0, 5] },
    right: { upper: [10, -20, 0], lower: [30, 0, 0], hand: [0, 0, -5] },
  };
  const toward: Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles> = {
    left: { upper: [60, 10, 0], lower: [5, 0, 0], hand: [0, 0, 0] },
    right: { upper: [60, -10, 0], lower: [5, 0, 0], hand: [0, 0, 0] },
  };
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0.6, z: 0 },
    yaw: 0,
    pitch: 70,
    roll: 0,
    joints: { spine: [15, 0, 0] },
    limbs: {
      leftArm: { target: { kind: "point", at: { x: 0.2, y: 0, z: 0.4 }, frame: "world" } },
      rightArm: { target: { kind: "point", at: { x: -0.2, y: 0, z: 0.4 }, frame: "world" } },
      leftLeg: { target: { kind: "point", at: { x: 0.1, y: 0, z: -0.4 }, frame: "world" } },
    } as IAutoMovieMotionHumanPosture["limbs"],
  };
  function near(actual: readonly number[] | undefined, expected: readonly number[], label: string): void {
    assert.ok(actual !== undefined, label);
    for (const [i, value] of expected.entries())
      // Degrees; a joint-space blend may round-trip through a rotation.
      assert.ok(Math.abs(actual![i]! - value) <= 1e-6, `${label}[${i}]: ${actual![i]} vs ${value}`);
  }

  test("writes the held angles at ratio 0 and the target angles at ratio 1 on each arm joint", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const read = prepareCrawlArmPosture(body, held, toward);
    for (const [ratio, angles] of [[0, held], [1, toward]] as const)
      for (const side of ["left", "right"] as const) {
        const written = read(posture, ratio).joints;
        near(written[`${side}UpperArm`], angles[side].upper, `${side} upper at ${ratio}`);
        near(written[`${side}LowerArm`], angles[side].lower, `${side} lower at ${ratio}`);
        near(written[`${side}Hand`], angles[side].hand, `${side} hand at ${ratio}`);
      }
  });

  test("removes both arm goals and keeps the root, trunk and other limbs", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const written: IAutoMovieMotionHumanPosture = prepareCrawlArmPosture(body, held, toward)(posture, 0.5);
    assert.equal(written.limbs.leftArm, undefined);
    assert.equal(written.limbs.rightArm, undefined);
    assert.equal(written.limbs.leftLeg, posture.limbs.leftLeg);
    assert.deepEqual(written.root, posture.root);
    assert.equal(written.pitch, posture.pitch);
    assert.deepEqual(written.joints.spine, posture.joints.spine);
    assert.ok(posture.limbs.leftArm !== undefined, "the input posture keeps its goals");
  });

  test("lays each digit the posture leaves out linearly from rest toward the flat shape", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const written = prepareCrawlArmPosture(body, held, toward)(posture, 0.25).joints;
    for (const side of ["left", "right"] as const)
      for (const [bone, flat] of Object.entries(FLAT[side]))
        near(
          written[bone as keyof typeof written],
          [flat![0] * 0.25, flat![1] * 0.25, flat![2] * 0.25],
          `${side} ${bone}`,
        );
  });

  test("starts a digit from the posture's own angle when the held angles leave it out", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const [bone, flat] = Object.entries(FLAT.left)[0]!;
    const curled: IAutoMovieMotionHumanPosture = {
      ...posture,
      joints: { ...posture.joints, [bone]: [40, 0, 0] },
    };
    const written = prepareCrawlArmPosture(body, held, toward)(curled, 0.5).joints;
    near(
      written[bone as keyof typeof written],
      [40 + (flat![0] - 40) * 0.5, flat![1] * 0.5, flat![2] * 0.5],
      bone,
    );
  });
});
