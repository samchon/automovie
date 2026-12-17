import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieCoreGravity } from "@automovie/core";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { prepareFlightCourse } from "./prepareFlightCourse";

const g: number = AutoMovieCoreGravity.STANDARD;

describe("prepareFlightCourse", () => {
  let body: IAutoMovieMotionHumanBody;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
  });

  test("rises to its apex and falls back to its own level", () => {
    const solved = prepareFlightCourse(
      motionActionContext(body, {}),
      { type: "course", apex: 0.5 },
      "launch",
    );
    assert.ok(solved.success);
    const w: number = Math.sqrt(2 * g * 0.5);
    assert.ok(Math.abs(solved.value.seconds - (2 * w) / g) < 1e-12);
    assert.deepEqual(solved.value.velocity(0.1), { x: 0, y: w, z: 0 });
  });

  test("launches a timed course at the speed that returns it on time", () => {
    const solved = prepareFlightCourse(
      motionActionContext(body, {}),
      { type: "course", duration: 0.6 },
      "launch",
    );
    assert.ok(solved.success);
    assert.equal(solved.value.seconds, 0.6);
    assert.ok(Math.abs(solved.value.velocity(0).y - (g * 0.6) / 2) < 1e-12);
  });

  test("keeps the entered level velocity on request", () => {
    const solved = prepareFlightCourse(
      motionActionContext(body, {}, { velocity: { x: 3, y: 0, z: -1 } }),
      { type: "course", apex: 0.4, travel: "entered" },
      "launch",
    );
    assert.ok(solved.success);
    const velocity = solved.value.velocity(0.2);
    assert.equal(velocity.x, 3);
    assert.equal(velocity.z, -1);
  });

  test("refuses a course with both an apex and a duration", () => {
    const refused = prepareFlightCourse(
      motionActionContext(body, {}),
      { type: "course", apex: 0.5, duration: 1 },
      "launch",
    );
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.axis, "launch.apex");
  });
});
