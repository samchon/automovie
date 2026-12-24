import { nclose } from "@automovie/config";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import type { IRomScan } from "./IRomScan";
import { prepareScanBoneRom } from "./prepareScanBoneRom";

/** A joint of a crane, which no table knows. */
const boom = "boom" as AutoMovieHumanoidBone;

/** Its long axis is Y, or X. */
const upright: IAutoMovieJointAxes = { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 0, z: 1 }, twist: { x: 0, y: 1, z: 0 } };
const level: IAutoMovieJointAxes = { flexion: { x: 0, y: 1, z: 0 }, abduction: { x: 0, y: 0, z: 1 }, twist: { x: 1, y: 0, z: 0 } };

const range: IAutoMovieJointConstraint = {
  flexion: { min: -40, max: 40 }, abduction: { min: -40, max: 40 }, twist: { min: -10, max: 10 },
  swingTwist: { twist: { min: -10, max: 10 } },
};

/** What the scan reports for a joint turned by 30 degrees about Y. */
function faults(scan: IRomScan): readonly (readonly [string, number])[] {
  const found: [string, number][] = [];
  const joint: IAutoMovieJointPose = { bone: boom, flexion: 0, abduction: 0, twist: 0 };
  const turned: IAutoMovieQuaternion = prepareAxisAngle({ x: 0, y: 1, z: 0 })(30);
  scan(joint, (part, _actual, excess) => found.push([part, excess]), turned);
  return found;
}

describe("prepareScanBoneRom", (): void => {
  test("reads one turn as a twist past its range or as a swing inside it, by the axes of the bone", (): void => {
    for (const scan of [
      prepareScanBoneRom({ bone: boom, axes: upright }, range),
      prepareScanBoneRom({ bone: boom, axes: upright }, range, level),
      prepareScanBoneRom({ bone: boom }, range, upright),
    ]) {
      const [fault, ...others] = faults(scan);
      assert.ok(fault !== undefined && fault[0] === "twist" && nclose(fault[1], 20, 1e-9));
      assert.deepEqual(others, []);
    }
    assert.deepEqual(faults(prepareScanBoneRom({ bone: boom, axes: level }, range, upright)), []);
  });

  test("refuses a range of swing and twist without axes, and needs none for plain ranges", (): void => {
    assert.throws(() => prepareScanBoneRom({ bone: boom }, range), /boom/u);
    const { swingTwist: _both, ...plain } = range;
    const found: string[] = [];
    prepareScanBoneRom({ bone: boom }, plain)({ bone: boom, flexion: 50, abduction: 0, twist: 0 }, (part) => found.push(part));
    assert.deepEqual(found, ["flexion"]);
  });
});
