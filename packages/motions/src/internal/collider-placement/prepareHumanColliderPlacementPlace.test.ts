import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanColliderPlacementPlace } from "./prepareHumanColliderPlacementPlace";

type Placed = ReturnType<ReturnType<typeof prepareHumanColliderPlacementPlace<number>>>[number];

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("world collider placement", () => {
  it("retains neutral profile order and prepared data across sparse reads", () => {
    const rows: readonly IAutoMovieMotionHumanColliders.ISegment[] = [
      {
        bone: "leftHand",
        offset: { x: 0, y: 0, z: 0 },
        rotation: IDENTITY,
        shapes: [],
      },
      {
        bone: "chest",
        offset: { x: 2, y: 0, z: 0 },
        rotation: IDENTITY,
        shapes: [],
      },
      {
        bone: "hips",
        offset: { x: 1, y: 0, z: 0 },
        rotation: IDENTITY,
        shapes: [],
      },
    ];
    const preparedBones: string[] = [];
    const read: (bones: IAutoMovieResolvedBones) => Placed[] =
      prepareHumanColliderPlacementPlace(
        rows,
        (segment: IAutoMovieMotionHumanColliders.ISegment, ordinal: number): number => {
          preparedBones.push(segment.bone);
          return ordinal + 10;
        },
      );
    const posed: Array<IAutoMovieResolvedBone | undefined> = [];
    posed[AutoMovieEngineBoneIndex.hips] = {
      bone: "hips",
      localRotation: IDENTITY,
      worldPosition: { x: 4, y: 1, z: 0 },
      worldRotation: IDENTITY,
    };
    posed[AutoMovieEngineBoneIndex.chest] = {
      bone: "chest",
      localRotation: IDENTITY,
      worldPosition: { x: 1, y: 5, z: -1 },
      worldRotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    };

    const all: Placed[] = read(posed);
    const chest: Placed = all[0]!;
    assert.deepEqual(all.map(({ bone, prepared }) => [bone, prepared]), [
      ["chest", 11],
      ["hips", 12],
    ]);
    assert.ok(Math.abs(chest.pose.position.x - 1) < 1e-12);
    assert.ok(Math.abs(chest.pose.position.y - 7) < 1e-12);
    assert.equal(chest.pose.position.z, -1);
    assert.deepEqual(all[1]?.pose.position, { x: 5, y: 1, z: 0 });

    delete posed[AutoMovieEngineBoneIndex.chest];
    assert.deepEqual(read(posed).map(({ prepared }) => prepared), [12]);
    assert.deepEqual(preparedBones, ["leftHand", "chest", "hips"]);
  });
});
