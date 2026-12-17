import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieCoreGravity } from "@automovie/core";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { prepareFlightLaunch } from "./prepareFlightLaunch";

const g: number = AutoMovieCoreGravity.STANDARD;

describe("prepareFlightLaunch", () => {
  let body: IAutoMovieMotionHumanBody;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
  });

  test("returns the kept share of the fall plus the push from a rebound", () => {
    const incoming = { x: 0.5, y: -5, z: 0 };
    const launched = prepareFlightLaunch(
      motionActionContext(body, {}),
      { type: "rebound", keep: 0.5, push: 1, apex: 1.9 },
      0,
      incoming,
      0,
      "launch",
    );
    assert.ok(launched.success);
    const height: number = 0.5 * (25 / (2 * g)) + 1;
    assert.ok(Math.abs(launched.value.y - Math.sqrt(2 * g * height)) < 1e-12);
    assert.equal(launched.value.x, 0.5);
  });

  test("stops a rebound at its apex", () => {
    const launched = prepareFlightLaunch(
      motionActionContext(body, {}),
      { type: "rebound", keep: 0.9, push: 0.2, apex: 1 },
      0,
      { x: 0, y: -8, z: 0 },
      0,
      "launch",
    );
    assert.ok(launched.success);
    assert.ok(Math.abs(launched.value.y - Math.sqrt(2 * g)) < 1e-12);
  });

  test("adds an impulse over the body's mass", () => {
    const launched = prepareFlightLaunch(
      motionActionContext(body, {}),
      { type: "impulse", impulse: { x: body.massModel.mass, y: 0, z: 0 } },
      0,
      { x: 0, y: 1, z: 0 },
      0,
      "launch",
    );
    assert.ok(launched.success);
    assert.ok(Math.abs(launched.value.x - 1) < 1e-12);
    assert.equal(launched.value.y, 1);
  });

  test("adds a carried push to the carried velocity", () => {
    const launched = prepareFlightLaunch(
      motionActionContext(body, {}),
      { type: "carried", push: { x: 0, y: 2, z: 0 } },
      0,
      { x: 1, y: 0, z: 0 },
      0,
      "launch",
    );
    assert.ok(launched.success);
    assert.deepEqual(launched.value, { x: 1, y: 2, z: 0 });
  });
});
