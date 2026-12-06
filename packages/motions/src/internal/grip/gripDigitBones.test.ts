import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { gripDigitBones } from "./gripDigitBones";

test("keeps the full grip when no digits are selected", () => {
  assert.equal(gripDigitBones("left", "precision", undefined), undefined);
});

test("writes only the selected digits' bones", () => {
  const bones = gripDigitBones("right", "power", ["Index"])!;
  assert.ok(bones.length > 0);
  assert.ok(bones.every((bone) => bone.startsWith("rightIndex")));
});

test("refuses no digit, a repeated digit or one the grip kind does not close", () => {
  for (const digits of [[], ["Index", "Index"], ["Little"]] as const)
    assert.throws(
      () => gripDigitBones("left", "precision", digits as never),
      (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "digits.close",
    );
});
