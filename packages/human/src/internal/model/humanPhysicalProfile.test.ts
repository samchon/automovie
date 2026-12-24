import type { AutoMovieVector3Tuple, IAutoMovieHumanCanonicalBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanCanonicalBodyPrepare } from "../canonical-body/canonical-body/humanCanonicalBodyPrepare";
import { M_AVERAGE } from "../test/people/M_AVERAGE";
import { humanPhysicalProfile } from "./humanPhysicalProfile";

const { joints, profile }: IAutoMovieHumanCanonicalBody.IBody = humanCanonicalBodyPrepare(
  M_AVERAGE.params, { id: "m-average", mass: M_AVERAGE.mass },
);

/** Left, up and forward become forward, up and left. */
function turn([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [z, y, x];
}

// The stated weight, as the canonical body was built. The sum of its parts rounds differently.
const weighed: humanPhysicalProfile.IInput["segments"] = { ...profile, mass: M_AVERAGE.mass };

const input: humanPhysicalProfile.IInput = {
  joints, segments: weighed, sex: "male", stature: M_AVERAGE.params.body.anatomy.stature! / 1000,
  bones: joints.map(({ position, tip, heel, heelMiddle, ballMiddle, ...bone }) => ({
    ...bone, position: turn(position), tip: tip && turn(tip),
    ...(heel && { heel: turn(heel) }), ...(heelMiddle && { heelMiddle: turn(heelMiddle) }),
    ...(ballMiddle && { ballMiddle: turn(ballMiddle) }),
  })),
};

test("a figure takes the drives of the canonical body and keeps its own masses", (): void => {
  const heavy: humanPhysicalProfile.IInput["segments"] = {
    ...weighed, segments: profile.segments.map((segment) =>
      segment.bone === "head" ? { ...segment, mass: 2 * segment.mass } : segment),
  };
  const result: ReturnType<typeof humanPhysicalProfile> = humanPhysicalProfile({ ...input, segments: heavy });
  assert.ok(result.success);
  assert.deepEqual(result.value.joints, profile.joints);
  assert.deepEqual(result.value.materials, profile.materials);
  assert.deepEqual(result.value.segments, heavy.segments);
});

test("the warnings name the turns whose strength nobody measured, and what stands for a missing fact", (): void => {
  const named = (given: humanPhysicalProfile.IInput): string[] => {
    const result: ReturnType<typeof humanPhysicalProfile> = humanPhysicalProfile(given);
    assert.ok(result.success && result.warnings);
    assert.ok(result.warnings.every(({ severity }) => severity === "warning"));
    return result.warnings.map(({ value }) => String(value));
  };
  const [guessed, ...rest]: string[] = named(input);
  assert.ok(guessed!.split(", ").includes("neck.flexion"));
  assert.ok(!guessed!.includes("leftFoot.flexion"));
  assert.deepEqual(rest, ["drives", "gains", "skin"]);
  assert.deepEqual(named({ ...input, sex: undefined, stature: undefined }).slice(1), [...rest, "stature", "sex"]);
});

test("a figure without a foot names the joint that it lacks", (): void => {
  const result: ReturnType<typeof humanPhysicalProfile> = humanPhysicalProfile({
    ...input, joints: joints.filter(({ bone }) => bone !== "leftFoot"),
  });
  assert.ok(!result.success);
  assert.match(result.errors[0]!.reason, /leftFoot/u);
});
