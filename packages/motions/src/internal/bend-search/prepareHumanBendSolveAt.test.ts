import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HumanBendSolveFixture } from "../test/motions/HumanBendSolveFixture";
import { prepareHumanBendSolveAt } from "./prepareHumanBendSolveAt";
import { prepareHumanBendSolveKeys } from "./prepareHumanBendSolveKeys";

const { accepted, assertOnWristCircle, bendFixture, preparePreset } = HumanBendSolveFixture;

test("refuses geometric reach beyond elbow flexion at sampling or eager key preparation", async (): Promise<void> => {
  const fixture = await bendFixture();
  const { body, posture, shoulder, upper, forearm } = fixture;
  const flexion = AutoMovieCoreKinematics.getConstraint(
    "leftLowerArm",
    body.bones[AutoMovieCoreBoneIndex.leftLowerArm]!.constraint,
  )!.flexion!.max + 1;
  // The law of cosines gives a wrist inside the limb span but past its ROM.
  const distance: number = Math.sqrt(
    upper ** 2 +
      forearm ** 2 +
      2 * upper * forearm * Math.cos((flexion * Math.PI) / 180),
  );
  assert.ok(distance > Math.abs(upper - forearm) && distance < upper + forearm);
  const point: IAutoMovieVector3 = { ...shoulder, z: shoulder.z + distance };
  const fixed = { body, side: "left" } as const;
  const sample = prepareHumanBendSolveAt(fixed, preparePreset)({ posture });
  const failed: ReturnType<typeof sample> = sample({ point });
  assert.ok(!failed.success);
  assert.equal(failed.value, null);
  assert.equal(failed.errors[0]!.axis, "elbow");
  assert.equal(failed.errors[0]!.kind, "reach");
  const mixed: ReturnType<typeof prepareHumanBendSolveKeys> =
    prepareHumanBendSolveKeys(fixed, [
      { time: 0.25, posture, point },
      { time: 0.5, posture, point: fixture.point },
    ], preparePreset);
  assert.ok(!mixed.success);
  assert.equal(mixed.errors[0]!.axis, "elbow");
  assert.equal(mixed.errors[0]!.kind, "reach");
  assert.equal(mixed.errors[0]!.path, "keys[0].elbow");
  assert.ok(mixed.value !== null);
  assert.equal(mixed.value(0.25), undefined);
  assertOnWristCircle(fixture, fixture.point, mixed.value(0.5)!);
  const declined: ReturnType<typeof prepareHumanBendSolveKeys> =
    prepareHumanBendSolveKeys(fixed, [{ time: 0.25, posture, point }], preparePreset);
  assert.ok(!declined.success);
  assert.equal(declined.value, null);
  assert.equal(declined.errors[0]!.axis, "elbow");
  assert.equal(declined.errors[0]!.kind, "reach");

  const fallback = { ...fixed, fallback: "tucked" } as const;
  const expected: IAutoMovieVector3 = preparePreset(body, "left", "tucked")(posture);
  const read = prepareHumanBendSolveAt(fallback, preparePreset)({ posture });
  const keyed: (t: number) => IAutoMovieVector3 | undefined = accepted(prepareHumanBendSolveKeys(fallback, [{ time: 0.25, posture, point }], preparePreset));
  assert.ok(vclose(accepted(read({ point })), expected, 1e-9));
  assert.ok(vclose(keyed(0.25)!, expected, 1e-9));
});

test("shares placed clearance for several wrist circles and returns owned fallback hints", async (): Promise<void> => {
  const fixture = await bendFixture();
  const { body, posture, point, shoulder, upper, forearm } = fixture;
  const second: IAutoMovieVector3 = { ...point, z: point.z + 0.001 };
  const beyond: IAutoMovieVector3 = {
    ...shoulder,
    x: shoulder.x + upper + forearm + 0.001,
  };
  let placements = 0;
  let profileReads = 0;
  const counted: IAutoMovieMotionHumanBody = {
    ...body,
    get tangle(): IAutoMovieMotionHumanBody["tangle"] {
      ++profileReads;
      return body.tangle;
    },
    poseResolution: {
      ...body.poseResolution,
      resolveMap(pose: IAutoMoviePose): IAutoMovieResolvedBones {
        ++placements;
        return body.poseResolution.resolveMap(pose);
      },
    },
  };
  const read = prepareHumanBendSolveAt(
    { body: counted, side: "left", fallback: "hang" },
    preparePreset,
  )({ posture });
  const preparedProfiles: number = profileReads;
  assert.equal(placements, 1);
  assert.ok(preparedProfiles > 0);

  const firstElbow: IAutoMovieVector3 = accepted(read({ point }));
  const secondElbow: IAutoMovieVector3 = accepted(read({ point: second }));
  assertOnWristCircle(fixture, point, firstElbow);
  assertOnWristCircle(fixture, second, secondElbow);
  const fallback: IAutoMovieVector3 = accepted(read({ point: beyond }));
  assert.ok(vclose(fallback, preparePreset(body, "left", "hang")(posture), 1e-9));

  const elbowCopy: IAutoMovieVector3 = { ...firstElbow };
  const fallbackCopy: IAutoMovieVector3 = { ...fallback };
  firstElbow.x += 1;
  fallback.x += 1;
  assert.ok(vclose(accepted(read({ point })), elbowCopy, 1e-9));
  assert.ok(vclose(accepted(read({ point: beyond })), fallbackCopy, 1e-9));
  assert.equal(placements, 1);
  assert.equal(profileReads, preparedProfiles);
});
