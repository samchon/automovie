import type { IAutoMovieJointPose, IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { compareHumanPose } from "./compareHumanPose";

describe("compareHumanPose", () => {
  const root = (x: number): NonNullable<IAutoMoviePose["root"]> => ({
    translation: { x, y: 0.9, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  });
  const pose = (
    rooted: IAutoMoviePose["root"],
    joints: IAutoMovieJointPose[],
  ): IAutoMoviePose => ({ skeleton: "human", root: rooted, joints });
  const spine: IAutoMovieJointPose = { bone: "spine", flexion: 5, abduction: null, twist: null };
  const chest: IAutoMovieJointPose = { bone: "chest", flexion: null, abduction: null, twist: 3 };

  test("the root decides before the joints, no root first", () => {
    assert.equal(compareHumanPose(pose(null, [spine]), pose(root(0), [])), -1);
    assert.equal(compareHumanPose(pose(root(-1), [spine]), pose(root(1), [])), -1);
  });

  test("a mirrored root at the midline orders before its unmirrored self", () => {
    // The mirror negates x: a root at x = 0 becomes x = -0.
    assert.deepStrictEqual(
      [compareHumanPose(pose(root(-0), []), pose(root(0), [])), compareHumanPose(pose(root(0), []), pose(root(-0), []))],
      [-1, 1],
    );
  });

  test("the joints are read in bone name order, not as listed", () => {
    assert.equal(compareHumanPose(pose(root(0), [spine, chest]), pose(root(0), [chest, spine])), 0);
    // By name, "chest" is read first: its twist decides over the spine's flexion.
    assert.equal(
      compareHumanPose(
        pose(root(0), [{ ...spine, flexion: 90 }, chest]),
        pose(root(0), [spine, { ...chest, twist: 4 }]),
      ),
      -1,
    );
  });

  test("a pose with fewer joints orders before one extending it", () => {
    assert.equal(compareHumanPose(pose(root(0), [chest]), pose(root(0), [chest, spine])), -1);
  });

  test("leaves the caller's joint listing as it was", () => {
    const joints: IAutoMovieJointPose[] = [spine, chest];
    compareHumanPose(pose(null, joints), pose(null, [chest]));
    assert.deepStrictEqual(joints, [spine, chest]);
  });
});
