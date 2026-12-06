import type { IAutoMovieBone, IAutoMovieJointConstraint, IAutoMovieJointPose, IAutoMovieTransform } from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareJointRomOvershoot } from "./prepareJointRomOvershoot";
import { prepareScanJointRom } from "./prepareScanJointRom";

const REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

test("reports per-axis limit faults and total overshoot", (): void => {
  const constraint: IAutoMovieJointConstraint = {
    flexion: { min: -10, max: 20 },
    abduction: { min: 0, max: 30 },
    twist: null,
  };
  const report = prepareScanJointRom(
    "leftUpperArm",
    constraint,
  );
  const overshoot = prepareJointRomOvershoot(
    "leftUpperArm",
    constraint,
  );
  function pose(
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): IAutoMovieJointPose {
    return {
      bone: "leftUpperArm",
      flexion,
      abduction,
      twist,
    };
  }
  function scan(
    joint: IAutoMovieJointPose,
  ): [string, number, number | undefined][] {
    const faults: [string, number, number | undefined][] = [];
    report(joint, (part, actual, excess) => {
      faults.push([part, actual, excess]);
    });
    return faults;
  }
  assert.deepEqual(scan(pose(5, 10, 0)), [], "inside");
  assert.deepEqual(scan(pose(null, null, null)), [], "rest");
  assert.deepEqual(
    scan(pose(50, -5, 7)),
    [
    ["flexion", 50, 30],
    ["abduction", -5, 5],
    ["twist", 7, 7],
  ],
    "faults",
  );
  assert.deepEqual(overshoot(pose(50, -5, 7)), 42, "sum");
});
