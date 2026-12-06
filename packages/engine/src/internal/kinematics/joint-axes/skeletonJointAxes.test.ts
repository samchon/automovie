import type { IAutoMovieJointAxes, IAutoMovieSkeleton, IAutoMovieBone, IAutoMovieTransform } from "@automovie/interface";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { NO_JOINT_AXES } from "./NO_JOINT_AXES";
import { skeletonJointAxes } from "./skeletonJointAxes";

const X: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 0, z: 1 },
  twist: { x: 0, y: 1, z: 0 },
};
const Y: IAutoMovieJointAxes = {
  flexion: { x: 0, y: 1, z: 0 },
  abduction: { x: 0, y: 0, z: 1 },
  twist: { x: 1, y: 0, z: 0 },
};
const REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

function skeleton(axes?: IAutoMovieJointAxes): IAutoMovieSkeleton {
  return {
    id: "s",
    bones: [
      { bone: "hips", parent: null, rest: REST, constraint: null },
      { bone: "spine", parent: "hips", rest: REST, constraint: null, axes },
    ],
  };
}

describe("skeletonJointAxes", () => {
  test("returns the host table itself, or the shared empty table, when no bone declares axes", () => {
    const host = { head: X };
    assert.equal(skeletonJointAxes(skeleton(), host), host);
    assert.equal(skeletonJointAxes(skeleton()), NO_JOINT_AXES);
  });

  test("lets a bone's declared axes win over the host table in a new table", () => {
    const host = { spine: X, head: X };
    const merged = skeletonJointAxes(skeleton(Y), host);
    assert.notEqual(merged, host);
    assert.equal(merged.spine, Y);
    assert.equal(merged.head, X);
    assert.equal(host.spine, X);
  });
});

const AXES: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};

function bone(
  name: IAutoMovieBone["bone"],
  parent: IAutoMovieBone["parent"],
  properties: Partial<Pick<IAutoMovieBone, "axes" | "constraint">> = {},
): IAutoMovieBone {
  return { bone: name, parent, rest: REST, constraint: null, ...properties };
}

describe("skeletonJointAxes", () => {
  test("merges declarations over host defaults without changing the host", () => {
    const authored: IAutoMovieJointAxes = {
      ...AXES,
      flexion: { x: -1, y: 0, z: 0 },
    };
    const host = { hips: AXES, spine: AXES };
    const skeleton: IAutoMovieSkeleton = {
      id: "axes",
      bones: [
        bone("hips", null),
        bone("spine", "hips", { axes: authored }),
        bone("chest", "spine", { axes: authored }),
      ],
    };
    assert.deepEqual(
      skeletonJointAxes(skeleton, host),
      {
        hips: AXES,
        spine: authored,
        chest: authored,
      },
    );
    assert.deepEqual(host, { hips: AXES, spine: AXES });
  });

  test("reuses the host table when the skeleton declares no axes", () => {
    const skeleton: IAutoMovieSkeleton = {
      id: "default",
      bones: [bone("hips", null)],
    };
    const host = { hips: AXES };
    assert.equal(
      skeletonJointAxes(skeleton, host),
      host,
    );
    assert.deepEqual(skeletonJointAxes(skeleton), {});
  });
});
