import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import type { IArm } from "./human-arm-trajectory/IArm";
import type { IProblem } from "./human-arm-trajectory/IProblem";
import { mirrorHumanArmTrajectory } from "./mirrorHumanArmTrajectory";

const HELD: IAutoMovieMotionHumanColliders.IFramed = {
  pose: {
    position: { x: 1 / 8, y: -1 / 16, z: 1 / 4 },
    rotation: { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
  },
  shapes: [
    {
      kind: "box",
      id: "shoe",
      material: "leather",
      transform: {
        position: { x: 1 / 32, y: 0, z: -1 / 16 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      halfExtents: { x: 1 / 16, y: 1 / 32, z: 1 / 8 },
    },
  ],
};

function problem(body: IAutoMovieMotionHumanBody, arm: Partial<IArm>): IProblem {
  return {
    body,
    times: [0, 1],
    ratio: (t: number): number => t,
    bases: [
      {
        pose: {
          skeleton: body.skeleton.id,
          root: {
            translation: { x: 1 / 4, y: 1, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          joints: [],
        },
        others: [],
      },
    ],
    arms: [
      {
        side: "right",
        rest: { upper: [0, 25, 0], lower: [85, 0, -25], hand: [0, 10, 0] },
        sites: [
          undefined,
          {
            point: { x: 1 / 2, y: 1, z: 1 / 4 },
            contact: { x: 1 / 32, y: 0, z: 1 / 16 },
            rotation: { x: 0, y: 0.6, z: 0, w: 0.8 },
            disc: 0.001,
          },
        ],
        ...arm,
      },
    ],
  };
}

describe("mirrorHumanArmTrajectory", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  test("a stationary contact keeps one reflected base and site", () => {
    const original: IProblem = problem(body, {});
    const arm: IArm = original.arms[0]!;
    const site = arm.sites[1]!;
    const base = original.bases[0]!;
    const image: IProblem = mirrorHumanArmTrajectory({
      ...original,
      bases: [base, base],
      arms: [{ ...arm, sites: [site, site] }],
    });
    assert.equal(image.bases[0], image.bases[1]);
    assert.equal(image.arms[0]!.sites[0], image.arms[0]!.sites[1]);
    assert.notEqual(image.bases[0], base);
    assert.notEqual(image.arms[0]!.sites[0], site);
  });

  test("puts every arm on the other side, its sites reflected across x = 0", () => {
    const image: IProblem = mirrorHumanArmTrajectory(problem(body, {}));
    const arm: IArm = image.arms[0]!;
    assert.equal(arm.side, "left");
    assert.equal(arm.sites[0], undefined);
    assert.deepStrictEqual(arm.sites[1], {
      point: { x: -1 / 2, y: 1, z: 1 / 4 },
      contact: { x: -1 / 32, y: 0, z: 1 / 16 },
      rotation: { x: 0, y: -0.6, z: -0, w: 0.8 },
      disc: 0.001,
    });
    assert.deepStrictEqual(image.bases[0]!.pose.root!.translation, { x: -1 / 4, y: 1, z: 0 });
  });

  test("names each declared rest's segment on the other side", () => {
    const image: IProblem = mirrorHumanArmTrajectory(
      problem(body, { rests: [{ part: "lowerArm", on: "rightUpperLeg" }] }),
    );
    assert.deepStrictEqual(image.arms[0]!.rests, [{ part: "lowerArm", on: "leftUpperLeg" }]);
  });

  test("reflects the held object in the hand's frame as the site's contact is", () => {
    const held = mirrorHumanArmTrajectory(problem(body, { held: HELD })).arms[0]!.held!;
    assert.deepStrictEqual(held.pose, {
      position: { x: -1 / 8, y: -1 / 16, z: 1 / 4 },
      rotation: { x: 0.5, y: -0.5, z: -0.5, w: 0.5 },
    });
    assert.deepStrictEqual(held.shapes[0]!.transform.position, { x: -1 / 32, y: 0, z: -1 / 16 });
  });

  test("an arm holding nothing gains no held object", () => {
    assert.equal("held" in mirrorHumanArmTrajectory(problem(body, {})).arms[0]!, false);
  });

  test("the mirror of the mirror is the problem, to the bit", () => {
    const own: IProblem = problem(body, { held: HELD });
    const back: IProblem = mirrorHumanArmTrajectory(mirrorHumanArmTrajectory(own));
    assert.deepStrictEqual(back.arms, own.arms);
    assert.deepStrictEqual(back.bases, own.bases);
  });
});
