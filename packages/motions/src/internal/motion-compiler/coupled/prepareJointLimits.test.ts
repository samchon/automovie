import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { readHumanLimits } from "../../reach-range/readHumanLimits";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { hatchJointLimits } from "./hatchJointLimits";
import { prepareJointLimits } from "./prepareJointLimits";

type Instant = "lead" | "hold" | "rest" | "start" | "end";

describe("prepareJointLimits", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: IAutoMovieMotionHumanPhases<Instant> = requireMotionValue(
    prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [
        { name: "lead", length: 0.5, fixed: true, event: false },
        { name: "hold", length: 1, fixed: true, event: false },
        { name: "rest", length: 0.5, fixed: true, event: false },
      ],
    }),
  );
  const own: IAutoMovieMotionHumanLimits.IJoint =
    readHumanLimits(context).joints.leftLowerArm!;
  const middle: IAutoMovieMotionHumanLimits.IJoint = {
    ...own,
    flexion: { minimum: 37.5, maximum: 112.5 },
  };

  function narrow(
    joint: IAutoMovieMotionHumanLimits.IJoint,
    start: Instant = "hold",
    end: Instant = "rest",
  ): ReturnType<typeof prepareJointLimits> {
    return prepareJointLimits(
      context,
      phases,
      hatchJointLimits(
        {
          type: "jointLimits",
          props: { joints: { leftLowerArm: joint }, start, end },
        },
        { path: "operands[1]" },
      ),
    );
  }

  function refused(result: ReturnType<typeof narrow>): string[] {
    assert.ok(!result.success);
    assert.equal(result.value, null);
    return result.errors.map(({ axis }: IAutoMovieMotionError): string => axis);
  }

  test("the narrowed range holds between its two instants and moves nothing", () => {
    const part = requireMotionValue(narrow(middle));
    assert.deepEqual(part.limits, [
      { start: 0.5, end: 1.5, joints: { leftLowerArm: middle } },
    ]);
    assert.deepEqual([part.tracks, part.events, part.contacts], [[], [], []]);
  });

  test("the whole own range and a single instant are admitted", () => {
    assert.ok(narrow(own).success);
    assert.deepEqual(requireMotionValue(narrow(own, "hold", "hold")).limits, [
      { start: 0.5, end: 0.5, joints: { leftLowerArm: own } },
    ]);
  });

  test("a range past the body's own at either end is refused", () => {
    const { minimum, maximum }: IAutoMovieMotionHumanLimits.IRange = own.flexion;
    for (const flexion of [
      { minimum, maximum: maximum + 1e-6 },
      { minimum: minimum - 1e-6, maximum },
    ])
      assert.deepEqual(refused(narrow({ ...own, flexion })), [
        "operands[1].props.joints.leftLowerArm.flexion",
      ]);
  });

  test("a bound that is no number is refused", () => {
    for (const flexion of [
      { ...own.flexion, minimum: NaN },
      { ...own.flexion, maximum: NaN },
    ])
      assert.deepEqual(refused(narrow({ ...own, flexion })), [
        "operands[1].props.joints.leftLowerArm.flexion",
      ]);
  });

  test("an empty range and a reversed window are each reported", () => {
    assert.deepEqual(
      refused(
        narrow({ ...own, twist: { minimum: 10, maximum: -10 } }, "rest", "hold"),
      ),
      ["operands[1].props.end", "operands[1].props.joints.leftLowerArm.twist"],
    );
  });
});
