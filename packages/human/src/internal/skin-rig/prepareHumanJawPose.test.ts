import { AutoMovieGeometryMath, AutoMovieGeometrySkinning } from "@automovie/geometry";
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
  const fallen: number = -0.02 - 0.08 * AutoMovieGeometryMath.sin(Math.PI / 6) - 0.03 * AutoMovieGeometryMath.cos(Math.PI / 6);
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

test("caches bone placement per distinct flexion (including -0 vs +0), skins only requested subset plus 2-ring halo, and matches full skin bit-for-bit", (): void => {
  // 5-vertex mesh: triangle (0,1,2), triangle (1,3,2), disconnected remote vertex 4.
  const mesh: IAutoMovieMesh = {
    positions: [
      0.08, 0.01, 0,
      0.08, -0.05, 0.01,
      0.08, -0.02, -0.02,
      0.08, -0.06, -0.01,
      0.08, -0.50, 0.50,
    ],
    indices: [0, 1, 2, 1, 3, 2],
    normals: null,
    uvs: null,
    skin: {
      joints: ["head", "jaw"],
      method: "dual-quaternion",
      boneIndices: [
        0, 0, 0, 0,
        1, 0, 0, 0,
        0, 1, 0, 0,
        1, 0, 0, 0,
        1, 0, 0, 0,
      ],
      weights: [
        1, 0, 0, 0,
        1, 0, 0, 0,
        0.4, 0.6, 0, 0,
        1, 0, 0, 0,
        1, 0, 0, 0,
      ],
      correctives: {
        moved: [1, 2],
        folds: [{
          center: { x: 0.08, y: -0.03, z: 0 },
          radius: { x: 0.05, y: 0.05, z: 0.05 },
          plateau: 0.38,
          share: 0.5,
          passes: 2,
          swings: [{
            bone: "jaw",
            parent: "head",
            axis: { x: 0, y: -1, z: 0 },
            toward: { x: 1, y: 0, z: 0 },
          }],
          from: 0.1,
          to: 0.8,
        }],
      },
    },
  };
  const baseRig = prepareHumanSkinPoser({
    rig: {
      type: "rig",
      id: "head",
      links: ["head", "jaw"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [{
        id: "jaw",
        parent: "head",
        child: "jaw",
        frame: { position: { x: 0, y: -0.02, z: 0 }, rotation: STILL },
        motion: {
          type: "axes",
          axes: [{ id: "flexion", motion: "turn", direction: { x: 0, y: 0, z: -1 }, range: null, rest: 0 }],
        },
      }],
    },
    root: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
  });
  let placeCalls: number = 0;
  const countedRig: typeof baseRig = {
    ...baseRig,
    place: (values) => {
      ++placeCalls;
      return baseRig.place(values);
    },
  };
  const pose = prepareHumanJawPose({ mesh, rig: countedRig, vertices: [0, 1, 2, 3] });
  const sparse: IAutoMovieMeshMorphTarget = {
    name: "sparse",
    indices: [1, 2, 4],
    positions: [0.002, -0.001, 0.003, -0.001, 0.004, -0.002, 0.005, 0.005, 0.005],
    normals: null,
  };
  const extra: IAutoMovieMeshMorphTarget = {
    name: "extra",
    indices: [3],
    positions: [0.001, -0.002, 0.001],
    normals: null,
  };

  // Repeated calls at 25 deg share one rig placement; -0 and +0 are distinct.
  const full25 = pose(25, [[sparse, 0.7]]);
  const active: (readonly [IAutoMovieMeshMorphTarget, number])[] = [[sparse, 0.7]];
  const scoped25 = pose(25, active, Int32Array.of(0, 1));
  // Mutating caller's target array after pose() must not affect ensure()/at().
  active.push([extra, 1]);
  assert.equal(placeCalls, 1);
  // Vertex 4 (remote) stays untouched (0) on scoped subset + ensure([0]).
  scoped25.ensure?.([0]);
  assert.equal(scoped25.skin[12], 0);
  assert.equal(scoped25.skin[13], 0);
  assert.equal(scoped25.skin[14], 0);
  // Every vertex in closure + 2-ring halo matches full skin bit-for-bit (Object.is).
  const out: number[] = [0, 0, 0];
  for (const v of [0, 1, 2, 3]) {
    scoped25.at?.(v, out);
    for (let k: number = 0; k < 3; ++k)
      assert.equal(Object.is(out[k], full25.skin[3 * v + k]), true, `v=${v} k=${k}`);
  }
  pose(0, [], Int32Array.of(0));
  pose(-0, [], Int32Array.of(0));
  pose(0, [[sparse, 0.5]], Int32Array.of(0));
  assert.equal(placeCalls, 3);
});
