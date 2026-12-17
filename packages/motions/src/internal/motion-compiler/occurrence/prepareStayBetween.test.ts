import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareStayBetween } from "./prepareStayBetween";

describe("prepareStayBetween", () => {
  let context: IAutoMovieMotionHumanActionContext;
  let phases: IAutoMovieMotionHumanPhases<"start" | "pass" | "end">;
  beforeAll(async () => {
    context = motionActionContext(await humanFixtureBody("m-average"), {});
    phases = requireMotionValue(
      prepareAuthoredHumanPhaseSequenceResult(context, {
        phases: [{ name: "pass", length: 1 }],
      }),
    );
  });

  test("accepts a point over the zone and on both lines, whatever its height or side", () => {
    // A takeover zone of 30 m along +Z.
    for (const target of [place(0, 0), place(0, 30), place(4, 12, 1.2)]) {
      const part = requireMotionValue(judge(target));
      assert.deepEqual(part.tracks, []);
      assert.deepEqual(part.contacts, []);
    }
  });

  test("refuses a point before the first line and past the second", () => {
    for (const z of [-0.1, 30.1]) {
      const result = judge(place(0, z));
      assert.ok(!result.success);
      assert.equal(result.errors[0]?.axis, "operands[2].props.target");
      assert.ok(Math.abs((result.errors[0]?.value as number) - z / 30) < 1e-12);
    }
  });

  test("refuses two lines through one place", () => {
    const result = judge(place(0, 0), place(0, 0, 2));
    assert.ok(!result.success);
    assert.equal(result.errors[0]?.axis, "operands[2].props.to");
  });

  test("refuses an instant the clock does not have", () => {
    const result = prepareStayBetween<string>(
      context,
      phases as IAutoMovieMotionHumanPhases<string>,
      { target: place(0, 1), from: place(0, 0), to: place(0, 30), time: "take" },
      "operands[2]",
    );
    assert.ok(!result.success);
    assert.equal(result.errors[0]?.axis, "operands[2].props.time");
  });

  function judge(
    target: IAutoMovieMotionFrameTarget,
    to: IAutoMovieMotionFrameTarget = place(0, 30),
  ): ReturnType<typeof prepareStayBetween> {
    return prepareStayBetween(
      context,
      phases,
      { target, from: place(0, 0), to, time: "pass" },
      "operands[2]",
    );
  }
});

function place(x: number, z: number, y: number = 0): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: {
      position: { x, y, z },
      rotation: AutoMovieCoreQuaternion.identity(),
    },
  };
}
