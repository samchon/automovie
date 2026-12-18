import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { defaultsNumber } from "../../defaults/defaultsNumber";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareLimbOffer } from "./prepareLimbOffer";
import { prepareOfferLimb } from "./prepareOfferLimb";

const LIMBS: AutoMovieHumanLimb[] = [
  "leftArm",
  "rightArm",
  "leftLeg",
  "rightLeg",
];

describe("prepareOfferLimb", () => {
  let context: IAutoMovieMotionHumanActionContext;
  let phases: IAutoMovieMotionHumanPhases<"start" | "launch" | "contact" | "end">;
  beforeAll(async () => {
    context = motionActionContext(await humanFixtureBody("m-average"), {});
    phases = requireMotionValue(
      prepareAuthoredHumanPhaseSequenceResult(context, {
        phases: [
          { name: "launch", length: 0.2 },
          { name: "contact", length: 0.3 },
        ],
      }),
    );
  });

  test("the capsules run unbroken along the shown limb, from its root to its end", () => {
    const resolved = context.body.poseResolution.resolveMap(context.entry.pose);
    for (const limb of LIMBS) {
      const { weapons } = requireMotionValue(
        prepareOfferLimb(
          context,
          phases,
          { limb, start: "launch", end: "contact" },
          "operands[0]",
        ),
      );
      assert.equal(weapons.length, 3);
      const ends = weapons.map(({ bone, tip, tail }) => {
        const { worldPosition, worldRotation } =
          resolved[AutoMovieCoreBoneIndex[bone]]!;
        return [tip, tail].map(
          (point: IAutoMovieVector3): IAutoMovieVector3 =>
            AutoMovieCoreVector3.add(
              worldPosition,
              AutoMovieCoreQuaternion.rotateVector(worldRotation, point),
            ),
        );
      });
      for (let i: number = 1; i < ends.length; ++i) {
        const gap: number = AutoMovieCoreVector3.distance(
          ends[i - 1]![1]!,
          ends[i]![0]!,
        );
        assert.ok(gap < 1e-9, `${limb} ${gap}`);
        // Where two capsules meet, neither is thicker than the one before.
        const { radius, tailRadius = radius } = weapons[i - 1]!;
        assert.ok(weapons[i]!.radius <= radius && tailRadius <= radius);
      }
    }
  });

  test("the limb is offered from the opening instant until its tail after the closing one", () => {
    const tail: number = defaultsNumber(context, { key: "weapon.tail" }).value;
    const part = requireMotionValue(
      prepareOfferLimb(
        context,
        phases,
        { limb: "rightArm", start: "launch", end: "contact" },
        "operands[0]",
      ),
    );
    for (const { start, end } of part.weapons) {
      assert.ok(Math.abs(start - phases.time("launch")) < 1e-12);
      assert.ok(Math.abs(end - phases.time("contact") - tail) < 1e-12);
    }
  });

  test("one capsule of a strike carries its record and what its preparation shows", () => {
    const record = (): never => assert.fail("read only when asked");
    const { weapons } = prepareLimbOffer(context, {
      limb: "leftLeg",
      start: 0.1,
      end: 0.4,
      record,
      telegraph: 0.6,
    });
    assert.deepEqual(
      weapons.map(({ telegraph }) => telegraph),
      [0.6, undefined, undefined],
    );
    assert.equal(weapons.filter((weapon) => weapon.record !== undefined).length, 1);
  });

  test("refuses a window that closes before it opens", () => {
    const result = prepareOfferLimb(
      context,
      phases,
      { limb: "rightArm", start: "contact", end: "launch" },
      "operands[1]",
    );
    assert.ok(!result.success);
    assert.equal(result.errors[0]?.axis, "operands[1].props.end");
  });
});
