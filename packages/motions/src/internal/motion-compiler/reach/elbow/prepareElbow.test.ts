import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../../test/motions/motionActionContext";
import { requireMotionValue } from "../../../test/motions/requireMotionValue";
import { prepareElbowLevel } from "./prepareElbowLevel";
import { prepareElbowPreset } from "./prepareElbowPreset";
import { prepareElbowStrain } from "./prepareElbowStrain";

describe("the elbow a bend names", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = {
    ...motionActionContext(body, {}).entry.posture,
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    // At rest, so each shoulder stands at its rest place.
    joints: {},
  };
  const { upperArm, forearm }: typeof body.measure = body.measure;
  function shoulder(side: AutoMovieHumanSide): IAutoMovieVector3 {
    return body.rest[AutoMovieCoreBoneIndex[`${side}UpperArm`]]!;
  }
  /** A wrist ahead of the shoulder, a little below it. */
  function wrist(side: AutoMovieHumanSide): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(shoulder(side), {
      x: side === "left" ? 0.05 : -0.05,
      y: -0.1,
      z: 0.6 * (upperArm + forearm),
    });
  }
  function assertOnArm(
    side: AutoMovieHumanSide,
    elbow: IAutoMovieVector3,
    point: IAutoMovieVector3,
  ): void {
    assert.ok(
      Math.abs(AutoMovieCoreVector3.distance(elbow, shoulder(side)) - upperArm) < 1e-3,
      "the elbow is an upper arm from the shoulder",
    );
    assert.ok(
      Math.abs(AutoMovieCoreVector3.distance(elbow, point) - forearm) < 1e-3,
      "the elbow is a forearm from the wrist",
    );
  }

  test("a named pose mirrors between the arms and moves with the trunk", () => {
    const left: IAutoMovieVector3 = prepareElbowPreset(body, "left", "akimbo")(posture);
    const right: IAutoMovieVector3 = prepareElbowPreset(body, "right", "akimbo")(posture);
    assert.ok(vclose(right, { ...left, x: -left.x }, 1e-3));
    assert.ok(left.x > shoulder("left").x, "the left elbow stands out to the left");
    const root: IAutoMovieVector3 = { x: 2, y: 0.5, z: -1 };
    assert.ok(
      vclose(
        prepareElbowPreset(body, "left", "akimbo")({ root, yaw: 90 }),
        { x: root.x + left.z, y: root.y + left.y, z: root.z - left.x },
        1e-12,
      ),
    );
  });

  test("the least strained elbow keeps both segments' lengths and mirrors between the arms", () => {
    const left: IAutoMovieVector3 = requireMotionValue(
      prepareElbowStrain({ body, side: "left" })({ posture })({ point: wrist("left") }),
    );
    const right: IAutoMovieVector3 = requireMotionValue(
      prepareElbowStrain({ body, side: "right" })({ posture })({ point: wrist("right") }),
    );
    assertOnArm("left", left, wrist("left"));
    assertOnArm("right", right, wrist("right"));
    assert.ok(vclose(right, { ...left, x: -left.x }, 1e-2));
  });

  test("a level segment lies nearer level than in the least strained arm", () => {
    const point: IAutoMovieVector3 = wrist("left");
    const natural: IAutoMovieVector3 = requireMotionValue(
      prepareElbowStrain({ body, side: "left" })({ posture })({ point }),
    );
    const upper: IAutoMovieVector3 = requireMotionValue(
      prepareElbowLevel({ body, side: "left" }, "upperArm")({ posture, point }),
    );
    const fore: IAutoMovieVector3 = requireMotionValue(
      prepareElbowLevel({ body, side: "left" }, "forearm")({ posture, point }),
    );
    assertOnArm("left", upper, point);
    assertOnArm("left", fore, point);
    const height: number = shoulder("left").y;
    assert.ok(Math.abs(upper.y - height) <= Math.abs(natural.y - height) + 1e-3);
    assert.ok(Math.abs(fore.y - point.y) <= Math.abs(natural.y - point.y) + 1e-3);
  });

  test("a wrist past the arm refuses, and a named pose stands in where one is given", () => {
    const point: IAutoMovieVector3 = AutoMovieCoreVector3.add(shoulder("left"), {
      x: 0,
      y: 0,
      z: 2 * (upperArm + forearm),
    });
    for (const place of [
      prepareElbowStrain({ body, side: "left" })({ posture }),
      (goal: { point: IAutoMovieVector3 }) =>
        prepareElbowLevel({ body, side: "left" }, "forearm")({ posture, ...goal }),
    ]) {
      const refused: ReturnType<typeof place> = place({ point });
      assert.ok(!refused.success);
      assert.equal(refused.errors[0]!.kind, "reach");
      assert.equal(refused.errors[0]!.axis, "elbow");
    }
    assert.deepEqual(
      requireMotionValue(
        prepareElbowStrain({ body, side: "left", fallback: "hang" })({ posture })({ point }),
      ),
      prepareElbowPreset(body, "left")(posture),
    );
  });
});
