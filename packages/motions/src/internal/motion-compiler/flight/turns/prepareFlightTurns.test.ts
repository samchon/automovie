import { AutoMovieCoreGravity, AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { readPostureHeading } from "../../body/readPostureHeading";
import { humanFixtureBody } from "../../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../../test/motions/motionActionContext";
import { admitFlightTurns } from "./admitFlightTurns";
import { prepareFlightTurns } from "./prepareFlightTurns";

const APEX: number = 0.4;
const g: number = AutoMovieCoreGravity.STANDARD;
const AIR: number = (2 * Math.sqrt(2 * g * APEX)) / g;

describe("prepareFlightTurns", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    context = motionActionContext(body, {});
  });

  test("turns a whole somersault about the take-off frame", () => {
    const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
    const joints: () => IAutoMovieMotionHumanPosture["joints"] = () => posture.joints;
    const prepared = prepareFlightTurns(
      context,
      { somersaults: 1, shape: "straight" },
      posture,
      joints,
      0,
      AIR,
      "flight.turns",
    );
    assert.ok(prepared.success, JSON.stringify(prepared.success ? null : prepared.errors));
    const q0 = readPostureHeading(posture);
    const start = prepared.value.orientation(0);
    assert.ok(AutoMovieCoreQuaternion.dot(q0, start) > 1 - 1e-9);
    const middle = prepared.value.orientation(AIR / 2);
    assert.ok(Math.abs(AutoMovieCoreQuaternion.dot(start, middle)) < 0.99);
  });

  test("refuses a hip-first turn until a body landing service exists", () => {
    const refused = admitFlightTurns({ somersaults: "hipFirst" }, "turns", 0);
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.axis, "turns.somersaults");
  });

  test("refuses a non-finite twist count", () => {
    const refused = admitFlightTurns(
      { somersaults: 1, twists: Number.POSITIVE_INFINITY },
      "turns",
      0,
    );
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.axis, "turns.twists");
  });
});
