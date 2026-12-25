import type { IAutoMovieMeshMorphTarget, IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanJawPose } from "./prepareHumanJawPose";
import { prepareHumanSkinPoser } from "./prepareHumanSkinPoser";

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

test("a shift read in the opened pose turns back to what moves the skin by it", (): void => {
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
    // The jaw hangs 20 mm under the origin of the head, and flexion opens it.
    rig: prepareHumanSkinPoser({
      rig: {
        type: "rig",
        id: "head",
        links: ["head", "jaw"].map((id) => ({ id, mass: null, solids: [] })),
        joints: [{
          id: "jaw", parent: "head", child: "jaw",
          frame: { position: { x: 0, y: -0.02, z: 0 }, rotation: STILL },
          motion: {
            type: "axes",
            axes: [{ id: "flexion", motion: "turn", direction: { x: 0, y: 0, z: -1 }, range: null, rest: 0 }],
          },
        }],
      },
      root: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
    }),
    vertices: [0, 1, 2, 2],
  });
  const shift: number[] = [0.001, 0.002, -0.003];
  const target: IAutoMovieMeshMorphTarget = {
    name: "any", indices: [0, 1, 2], positions: [...shift, ...shift, ...shift], normals: null,
  };
  const still: ReturnType<typeof pose> = pose(30, []);
  const { skin }: ReturnType<typeof pose> = pose(30, [[target, 0.5]]);
  // The jaw's own vertex, 80 mm before the hinge and 30 mm under it, falls by the turn of 30 degrees.
  const fallen: number = -0.02 - 0.08 * Math.sin(Math.PI / 6) - 0.03 * Math.cos(Math.PI / 6);
  assert.ok(Math.abs(still.skin[4]! - fallen) < 1e-12);
  const back: number[] = [0, 0, 0];
  for (const v of [0, 1, 2]) {
    still.turnBack(v, [0, 1, 2].map((axis: number): number => skin[3 * v + axis]! - still.skin[3 * v + axis]!), back);
    back.forEach((value: number, axis: number): void =>
      assert.ok(Math.abs(value - shift[axis]! / 2) < 1e-12, `vertex ${v} axis ${axis}`));
  }
});
