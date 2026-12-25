import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieMeshMorphTarget, IAutoMovieQuaternion } from "@automovie/interface";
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

test("repeated calls with sparse, dense, and zero-weight targets match prepareSkinMeshInto and stay isolated", (): void => {
  const mesh: IAutoMovieMesh = {
    positions: [0.08, 0.01, 0, 0.08, -0.05, 0.01, 0.08, -0.02, -0.02],
    indices: null, normals: null, uvs: null,
    skin: {
      joints: ["head", "jaw"], method: "dual-quaternion",
      boneIndices: [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0],
      weights: [1, 0, 0, 0, 1, 0, 0, 0, 0.4, 0.6, 0, 0],
    },
  };
  const rig = prepareHumanSkinPoser({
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
  });
  const pose = prepareHumanJawPose({ mesh, rig, vertices: [0, 1, 2] });
  const sparse: IAutoMovieMeshMorphTarget = {
    name: "sparse", indices: [1, 2], positions: [0.002, -0.001, 0.003, -0.001, 0.004, -0.002], normals: null,
  };
  const dense: IAutoMovieMeshMorphTarget = {
    name: "dense", indices: null, positions: [0.001, 0, -0.001, 0, 0.002, 0, 0.003, -0.002, 0.001], normals: null,
  };
  const calls: readonly [number, readonly (readonly [IAutoMovieMeshMorphTarget, number])[]][] = [
    [25, [[sparse, 0.7], [dense, 0.4]]],
    [15, [[sparse, 0], [dense, 1]]],
    [25, []],
  ];
  const outputs: Float64Array[] = [];
  for (const [flexion, targets] of calls) {
    const actual: Float64Array = pose(flexion, targets).skin;
    outputs.push(actual);
    const bones = rig.place([{ coordinate: { of: "jaw", axis: "flexion" }, value: flexion }]).bones;
    const expected: Float64Array = AutoMovieGeometrySkinning.prepareSkinMeshInto(
      { ...mesh, targets: targets.map(([target]) => target) },
      rig.rest,
    )(bones, new Float64Array(mesh.positions.length), targets.map(([, weight]) => weight));
    for (let i: number = 0; i < expected.length; ++i)
      assert.ok(Math.abs(actual[i]! - expected[i]!) < 1e-12, `flexion ${flexion} index ${i}`);
  }
  assert.notEqual(outputs[0], outputs[2]);
  assert.notDeepEqual(outputs[0], outputs[2]);
});
