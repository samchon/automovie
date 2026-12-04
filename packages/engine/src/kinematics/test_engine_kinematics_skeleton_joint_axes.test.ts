import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_kinematics_skeleton_joint_axes(): void {
  function axes(x: number): IAutoMovieJointAxes {
    return {
      flexion: { x, y: 0, z: 0 },
      abduction: { x: 0, y: 1, z: 0 },
      twist: { x: 0, y: 0, z: x },
    };
  }
  const A: IAutoMovieJointAxes = axes(1);
  const B: IAutoMovieJointAxes = axes(-1);
  function bone(
    name: "hips" | "spine",
    declared?: IAutoMovieJointAxes,
  ): IAutoMovieBone {
    return {
      bone: name,
      parent: name === "hips" ? null : "hips",
      rest: {
        translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint: null,
      ...(declared === undefined ? {} : { axes: declared }),
    };
  }
  function skeleton(bones: IAutoMovieBone[]): IAutoMovieSkeleton {
    return {
      id: "rig",
      bones,
    };
  }
  const host = { spine: A };

  // 1.
  assert.ok(
    AutoMovieEngineKinematics.skeletonJointAxes(skeleton([bone("hips"), bone("spine")]), host) === host,
    "host table",
  );
  // The JSON forms are compared whole: an equality that walks one side's keys
  // would not see a key missing from that side.
  function same(x: unknown, y: unknown): boolean {
    return JSON.stringify(x) === JSON.stringify(y);
  }
  assert.ok(
    same(AutoMovieEngineKinematics.skeletonJointAxes(skeleton([bone("hips"), bone("spine")])), {}),
    "empty",
  );

  // 2.
  const merged = AutoMovieEngineKinematics.skeletonJointAxes(
    skeleton([bone("hips", B), bone("spine")]),
    host,
  );
  assert.ok(same(merged, { spine: A, hips: B }), "merged");
  assert.ok(same(host, { spine: A }), "host kept");

  // 3.
  assert.deepEqual(
    AutoMovieEngineKinematics.skeletonJointAxes(skeleton([bone("hips"), bone("spine", B)]), host).spine,
    B,
    "declared wins",
  );
}
