import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieCoreGravity } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { evaluatorPrepareRead } from "../../evaluator/evaluatorPrepareRead";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { preparedMotion } from "../../test/motions/preparedMotion";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { measureFlightFall } from "./measureFlightFall";
import { prepareFlightFall } from "./prepareFlightFall";

const HEIGHT: number = 6;

describe("prepareFlightFall", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    context = motionActionContext(body, {}, { at: { x: 0, y: HEIGHT, z: 0 } });
  });

  test("carries the entered body down the measured fall to touchdown", () => {
    const props: Omit<IAutoMovieMotionHumanFlight.IFall<"drop" | "end">, "start" | "end"> = {
      velocity: { x: 1, y: 0, z: 0 },
    };
    const timed = measureFlightFall(context, { start: "drop", end: "end", ...props }, "fall");
    assert.ok(timed.success);
    const seconds: number = timed.value.seconds;
    const part = requireMotionValue(prepareFlightFall(
      context,
      requireMotionValue(prepareAuthoredHumanPhaseSequenceResult(context, {
        phases: [{ name: "drop", length: seconds, fixed: true, event: false }],
      })),
      { start: "drop", end: "end", ...props },
      "fall",
    ));
    const rest: IAutoMovieMotionHumanPosture = context.entry.posture;
    const read = evaluatorPrepareRead(body, {
      ...preparedMotion.of(part.tracks),
      end: seconds,
    });
    const g: number = AutoMovieCoreGravity.STANDARD;
    for (const t of [0, seconds / 3, seconds / 2, seconds]) {
      const { root } = read(t, [], undefined, rest);
      assert.ok(Math.abs(root.y - (rest.root.y - (g * t * t) / 2)) < 1e-6, `${root.y} at ${t} s`);
      assert.ok(Math.abs(root.x - (rest.root.x + t)) < 1e-6, `${root.x} at ${t} s`);
    }
    // The soles stood on the placement height, so the root comes down that far.
    const landed = read(seconds, [], undefined, rest);
    assert.ok(Math.abs(rest.root.y - landed.root.y - HEIGHT) < 0.01, `${landed.root.y}`);
  });

  test("refuses a fall that ends before it starts", () => {
    const refused = prepareFlightFall(
      context,
      requireMotionValue(prepareAuthoredHumanPhaseSequenceResult(context, {
        phases: [{ name: "drop", length: 1, fixed: true, event: false }],
      })),
      { start: "end", end: "drop" },
      "fall",
    );
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.axis, "fall.end");
  });
});
