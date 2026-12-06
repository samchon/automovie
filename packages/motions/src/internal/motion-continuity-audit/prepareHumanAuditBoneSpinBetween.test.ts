import type { IAutoMovieResolvedBone, IAutoMovieResolvedBones } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanAuditBoneSpinBetween } from "./prepareHumanAuditBoneSpinBetween";

const turned = (radians: number): IAutoMovieResolvedBone => ({
  bone: "head",
  localRotation: { x: 0, y: 0, z: 0, w: 1 },
  worldPosition: { x: 0, y: 1.6, z: 0 },
  worldRotation: { x: Math.sin(radians / 2), y: 0, z: 0, w: Math.cos(radians / 2) },
});

describe("prepareHumanAuditBoneSpinBetween", () => {
  const spin = prepareHumanAuditBoneSpinBetween("head", 1);

  test("reads the bone's world turn between two instants in degrees, the shorter way", () => {
    const a: IAutoMovieResolvedBones = [undefined, turned(0)];
    assert.ok(Math.abs(spin(a, [undefined, turned(Math.PI / 2)]) - 90) < 1e-9);
    // 300 degrees one way is 60 the other.
    assert.ok(Math.abs(spin(a, [undefined, turned((300 * Math.PI) / 180)]) - 60) < 1e-9);
    assert.equal(spin(a, a), 0);
  });

  test("refuses a reading that lost the bone at either instant", () => {
    assert.throws(() => spin([undefined, turned(0)], [undefined, undefined]), /lost head/);
  });
});
