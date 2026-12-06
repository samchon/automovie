import type { IAutoMovieSkeleton } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { lowerSkeletonNodes } from "./lowerSkeletonNodes";

const skeleton: IAutoMovieSkeleton = {
  id: "rig",
  bones: [
    {
      bone: "hips",
      parent: null,
      constraint: null,
      rest: {
        translation: { x: 0, y: 2, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 2, y: 3, z: 4 },
      },
    },
    {
      bone: "spine",
      parent: "hips",
      constraint: null,
      rest: {
        translation: { x: 1, y: 0.5, z: -1 },
        rotation: { x: 0, y: 0, z: 1, w: 0 },
        scale: { x: 4, y: 3, z: 2 },
      },
    },
  ],
};

describe("skeleton node lowering", () => {
  test("prefixes bone identifiers and parents under the placement root", () => {
    const nodes = lowerSkeletonNodes({
      skeleton,
      prefix: "actor/",
      rootParent: "placement",
    });
    assert.deepEqual(
      nodes.map(({ id, parent, kind }) => [id, parent, kind]),
      [
        ["actor/root", "placement", "group"],
        ["actor/hips", "actor/root", "bone"],
        ["actor/spine", "actor/hips", "bone"],
      ],
    );
    for (const [index, { rest }] of skeleton.bones.entries()) {
      const bone = nodes[index + 1]!;
      assert.equal(bone.transform.translation, rest.translation);
      assert.equal(bone.transform.rotation, rest.rotation);
      assert.deepEqual(bone.transform.scale, { x: 1, y: 1, z: 1 });
    }
  });

  test("gives bare nodes independent roots and bone scales", () => {
    const first = lowerSkeletonNodes({ skeleton });
    const second = lowerSkeletonNodes({ skeleton });
    assert.deepEqual(
      second.map(({ id, parent }) => [id, parent]),
      [
        ["root", null],
        ["hips", "root"],
        ["spine", "hips"],
      ],
    );

    first[0]!.transform.translation.x = 9;
    first[0]!.transform.rotation.w = 0;
    first[0]!.transform.scale.z = 8;
    first[1]!.transform.scale.y = 7;

    assert.deepEqual(second[0]!.transform, {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    });
    assert.deepEqual(second[1]!.transform.scale, { x: 1, y: 1, z: 1 });
    assert.deepEqual(skeleton.bones[0]!.rest.scale, { x: 2, y: 3, z: 4 });
  });
});
