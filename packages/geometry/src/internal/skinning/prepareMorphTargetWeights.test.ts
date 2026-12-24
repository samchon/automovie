import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointPose, IAutoMoviePose } from "@automovie/interface";

import { prepareMorphTargetWeights } from "./prepareMorphTargetWeights";

function pose(...joints: IAutoMovieJointPose[]): IAutoMoviePose {
  return { skeleton: "human", root: null, joints };
}

// The bulge follows elbow flexion from 0 at 0 degrees to 1 at 90 degrees.
const WEIGHTS = prepareMorphTargetWeights([
  { name: "smile" },
  { name: "bulge", driver: { factors: [{ type: "joint", bone: "leftLowerArm", axis: "flexion", curve: { points: [{ source: 0, output: 0 }, { source: 90, output: 1 }] } }] } },
  { name: "held", driver: null },
]);

describe("prepareMorphTargetWeights", () => {
  test("reads each driven weight from its bone's axis and leaves undriven targets unweighted", () => {
    assert.deepEqual(WEIGHTS(pose({ bone: "leftLowerArm", flexion: 45, abduction: null, twist: null })), [undefined, 0.5, undefined]);
  });

  test("holds the curve's ends outside its sources", () => {
    assert.deepEqual(WEIGHTS(pose({ bone: "leftLowerArm", flexion: 120, abduction: null, twist: null }))[1], 1);
    assert.deepEqual(WEIGHTS(pose({ bone: "leftLowerArm", flexion: -10, abduction: null, twist: null }))[1], 0);
  });

  test("reads an absent joint or a null angle as zero", () => {
    assert.equal(WEIGHTS(pose())[1], 0);
    assert.equal(WEIGHTS(pose({ bone: "leftLowerArm", flexion: null, abduction: 30, twist: null }))[1], 0);
    assert.equal(WEIGHTS(pose({ bone: "rightLowerArm", flexion: 90, abduction: null, twist: null }))[1], 0);
  });

  test("multiplies the weights that expressions give two other targets", () => {
    const line = { points: [{ source: 0, output: 0 }, { source: 1, output: 1 }] };
    const both = prepareMorphTargetWeights([
      { name: "press" },
      { name: "roll" },
      {
        name: "press_roll",
        driver: { factors: [{ type: "expression", target: "press", curve: line }, { type: "expression", target: "roll", curve: line }] },
      },
      {
        name: "press_bent",
        driver: { factors: [{ type: "expression", target: "press", curve: line }, { type: "joint", bone: "jaw", axis: "flexion", curve: { points: [{ source: 0, output: 0 }, { source: 20, output: 1 }] } }] },
      },
    ]);
    const open = pose({ bone: "jaw", flexion: 10, abduction: null, twist: null });
    const read = (weights: Record<string, number>) => both(open, (name) => weights[name]);
    assert.deepEqual(read({ press: 0.5, roll: 0.5 }), [undefined, undefined, 0.25, 0.25]);
    assert.deepEqual(read({ press: 1 }), [undefined, undefined, 0, 0.5]);
    assert.deepEqual(both(open), [undefined, undefined, 0, 0]);
  });

  test("multiplies joint factors for compound-pose correctives", () => {
    const combo = prepareMorphTargetWeights([
      {
        name: "shoulder_raise_twist",
        driver: {
          factors: [
            {
              type: "joint",
              bone: "leftUpperArm",
              axis: "abduction",
              curve: { points: [{ source: 0, output: 0 }, { source: 90, output: 1 }] },
            },
            {
              type: "joint",
              bone: "leftUpperArm",
              axis: "twist",
              curve: { points: [{ source: 0, output: 0 }, { source: 60, output: 1 }] },
            },
          ],
        },
      },
    ]);
    assert.equal(combo(pose({ bone: "leftUpperArm", flexion: null, abduction: 90, twist: 0 }))[0], 0);
    assert.equal(combo(pose({ bone: "leftUpperArm", flexion: null, abduction: 45, twist: 30 }))[0], 0.25);
    assert.equal(combo(pose({ bone: "leftUpperArm", flexion: null, abduction: 90, twist: 60 }))[0], 1);
  });
});
