import type {
  IAutoMovieMeshMorphTarget,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanJawPose } from "./prepareHumanJawPose";

function bones(jaw: IAutoMovieQuaternion): IAutoMovieResolvedBone[] {
  const still: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  return [
    { bone: "head", worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: still, localRotation: still },
    { bone: "jaw", worldPosition: { x: 0, y: -0.02, z: 0 }, worldRotation: jaw, localRotation: jaw },
  ];
}

test("a shift read in the opened pose turns back to what moves the skin by it", (): void => {
  const asked: number[] = [];
  // The first vertex rides the head, the second the jaw, the third both.
  const pose: ReturnType<typeof prepareHumanJawPose> = prepareHumanJawPose({
    mesh: {
      positions: [0.08, 0.01, 0, 0.08, -0.05, 0.01, 0.08, -0.02, -0.02],
      indices: null, normals: null, uvs: null,
      skin: {
        joints: ["head", "jaw"], method: "linear",
        boneIndices: [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0],
        weights: [1, 0, 0, 0, 1, 0, 0, 0, 0.4, 0.6, 0, 0],
      },
    },
    skeleton: { id: "head", bones: [] } as unknown as IAutoMovieSkeleton,
    restBones: bones({ x: 0, y: 0, z: 0, w: 1 }),
    follow: (input: IAutoMoviePose): IAutoMoviePose => input,
    resolve: (input: IAutoMoviePose): IAutoMovieResolvedBone[] => {
      const { flexion } = input.joints[0]!;
      asked.push(flexion!);
      const half: number = (-flexion! * Math.PI) / 360;
      return bones({ x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) });
    },
    vertices: [0, 1, 2, 2],
  });
  const shift: number[] = [0.001, 0.002, -0.003];
  const target: IAutoMovieMeshMorphTarget = {
    name: "any", indices: [0, 1, 2], positions: [...shift, ...shift, ...shift], normals: null,
  };
  const still: ReturnType<typeof pose> = pose(30, []);
  const { skin }: ReturnType<typeof pose> = pose(30, [[target, 0.5]]);
  assert.deepEqual(asked, [30, 30]);
  // The jaw's own vertex falls as the mouth opens.
  assert.ok(still.skin[4]! < -0.05);
  const back: number[] = [0, 0, 0];
  for (const v of [0, 1, 2]) {
    still.turnBack(v, [0, 1, 2].map((axis: number): number => skin[3 * v + axis]! - still.skin[3 * v + axis]!), back);
    back.forEach((value: number, axis: number): void =>
      assert.ok(Math.abs(value - shift[axis]! / 2) < 1e-12, `vertex ${v} axis ${axis}`));
  }
});
