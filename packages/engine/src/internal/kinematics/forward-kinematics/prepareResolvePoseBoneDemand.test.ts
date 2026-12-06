import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import { indexSkeletonTopology } from "./indexSkeletonTopology";
import { preparePoseDemand } from "./preparePoseDemand";
import { prepareResolvePoseBoneDemand } from "./prepareResolvePoseBoneDemand";
import { prepareSkeletonRig } from "./prepareSkeletonRig";

function link(
  bone: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  x: number,
  y: number,
): IAutoMovieBone {
  return {
    bone,
    parent,
    rest: {
      translation: { x, y, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    constraint: null,
  };
}

// hips(0,1) → spine(0,1) → head(2,0).
const BODY: IAutoMovieSkeleton = {
  id: "rig",
  bones: [
    link("hips", null, 0, 1),
    link("spine", "hips", 0, 1),
    link("head", "spine", 2, 0),
  ],
};

const RIG = prepareSkeletonRig(BODY, undefined, undefined, indexSkeletonTopology(BODY));

describe("prepareResolvePoseBoneDemand", () => {
  test("composes only the demand under the pose root and lists it in row order", () => {
    const demand = prepareResolvePoseBoneDemand(RIG, preparePoseDemand(RIG, ["head"]));
    const pose = {
      skeleton: BODY.id,
      joints: [],
      root: {
        translation: { x: 1, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    assert.deepEqual(
      demand.resolve(pose).map(({ bone, worldPosition }) => [bone, worldPosition]),
      [["head", { x: 3, y: 2, z: 0 }]],
    );
    assert.deepEqual(demand.map(pose)[BONE_INDEX.head]!.worldPosition, {
      x: 3,
      y: 2,
      z: 0,
    });
  });

  test("keeps an outer read intact through a nested read from a root accessor", () => {
    const demand = prepareResolvePoseBoneDemand(RIG, preparePoseDemand(RIG, ["head"]));
    const at = (x: number) => ({
      translation: { x, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    });
    let inner: number | undefined;
    const outer = demand.resolve({
      skeleton: BODY.id,
      joints: [],
      get root() {
        inner = demand.resolve({ skeleton: BODY.id, joints: [], root: at(-5) })[0]!
          .worldPosition.x;
        return at(4);
      },
    });
    assert.equal(inner, -3);
    assert.equal(outer[0]!.worldPosition.x, 6);
  });
});
