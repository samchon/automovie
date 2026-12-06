import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanColliderPlacementMinima } from "./prepareHumanColliderPlacementMinima";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function segment(
  bone: AutoMovieHumanoidBone,
  offset: IAutoMovieVector3,
  centre: IAutoMovieVector3,
  radius: number,
): IAutoMovieMotionHumanColliders.ISegment {
  return {
    bone,
    offset,
    rotation: IDENTITY,
    shapes: [
      {
        id: bone,
        kind: "sphere",
        material: "skin",
        radius,
        transform: { position: centre, rotation: IDENTITY },
      },
    ],
  };
}

describe("posed collider group minima", () => {
  it("reduces overlapping groups across sparse posed bones", () => {
    const rows: IAutoMovieMotionHumanColliders.ISegment[] = [
      segment("chest", { x: 2, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }, 1),
      segment("leftFoot", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, 1),
      segment("hips", { x: 0, y: 2, z: 0 }, { x: 0, y: 1, z: 0 }, 2),
      segment("neck", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, 1),
    ];
    const posed: Array<IAutoMovieResolvedBone | undefined> = [];
    posed[AutoMovieEngineBoneIndex.hips] = {
      bone: "hips",
      localRotation: IDENTITY,
      worldPosition: { x: 0, y: 5, z: 0 },
      worldRotation: IDENTITY,
    };
    posed[AutoMovieEngineBoneIndex.chest] = {
      bone: "chest",
      localRotation: IDENTITY,
      worldPosition: { x: 0, y: 4, z: 0 },
      worldRotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    };
    posed[AutoMovieEngineBoneIndex.neck] = {
      bone: "neck",
      localRotation: IDENTITY,
      worldPosition: { x: 0, y: -50, z: 0 },
      worldRotation: IDENTITY,
    };
    const membership: Array<readonly number[] | undefined> = [];
    membership[AutoMovieEngineBoneIndex.hips] = [0, 1];
    membership[AutoMovieEngineBoneIndex.chest] = [0, 2];
    membership[AutoMovieEngineBoneIndex.leftFoot] = [3];

    const minima: number[] = prepareHumanColliderPlacementMinima(rows, {
      count: 4,
      membership,
    })(posed);

    assert.deepEqual(minima.slice(0, 2), [6, 6]);
    assert.ok(Math.abs(minima[2]! - 8) < 1e-12);
    assert.equal(minima[3], Infinity);
    assert.deepEqual(prepareHumanColliderPlacementMinima(rows)(posed), [-51]);
  });
});
