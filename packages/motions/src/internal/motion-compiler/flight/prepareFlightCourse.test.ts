import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieCoreGravity } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { prepareFlightCourse } from "./prepareFlightCourse";

const g: number = AutoMovieCoreGravity.STANDARD;

function world(position: IAutoMovieVector3) {
  return {
    type: "world",
    transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  } as const;
}

function near(actual: number, expected: number, tolerance: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: ${actual} differs from ${expected} by more than ${tolerance}`,
  );
}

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
    near(solved.value.seconds, (2 * w) / g, 1e-12, "seconds");
    const velocity = solved.value.velocity(0.1);
    near(velocity.x, 0, 1e-12, "velocity x");
    near(velocity.y, w, 1e-12, "velocity y");
    near(velocity.z, 0, 1e-12, "velocity z");
  });

  test("launches a timed course at the speed that returns it on time", () => {
    const solved = prepareFlightCourse(
      motionActionContext(body, {}),
      { type: "course", duration: 0.6 },
      "launch",
    );
    assert.ok(solved.success);
    assert.equal(solved.value.seconds, 0.6);
    near(solved.value.velocity(0).y, (g * 0.6) / 2, 1e-12, "vertical launch");
  });

  test("launches a timed course between two world points at the closed-form velocity", () => {
    const context = motionActionContext(body, {});
    const root: IAutoMovieVector3 = context.entry.posture.root;
    const end: IAutoMovieVector3 = { x: root.x + 1.2, y: root.y + 0.4, z: root.z - 0.5 };
    const duration: number = 0.5;
    const solved = prepareFlightCourse(
      context,
      { type: "course", start: world(root), end: world(end), duration },
      "launch",
    );
    assert.ok(solved.success);
    assert.equal(solved.value.seconds, duration);
    const velocity = solved.value.velocity(0);
    near(velocity.x, 1.2 / duration, 1e-9, "velocity x");
    near(velocity.y, 0.4 / duration + (g * duration) / 2, 1e-9, "velocity y");
    near(velocity.z, -0.5 / duration, 1e-9, "velocity z");
  });

  test("keeps the entered level velocity on request", () => {
    const solved = prepareFlightCourse(
      motionActionContext(body, {}, { velocity: { x: 3, y: 0, z: -1 } }),
      { type: "course", apex: 0.4, travel: "entered" },
      "launch",
    );
    assert.ok(solved.success);
    const velocity = solved.value.velocity(0.2);
    near(velocity.x, 3, 1e-12, "velocity x");
    near(velocity.z, -1, 1e-12, "velocity z");
    const w: number = Math.sqrt(2 * g * 0.4);
    near(velocity.y, w, 1e-12, "velocity y");
  });

  test("refuses contradictory, out-of-range and malformed course declarations", () => {
    const context = motionActionContext(body, {});
    const root: IAutoMovieVector3 = context.entry.posture.root;
    const endAbove: IAutoMovieVector3 = { x: root.x, y: root.y + 1, z: root.z };
    const cases: readonly [IAutoMovieMotionHumanFlightCourse, string, string, unknown][] = [
      [{ type: "course" }, "launch.apex", "parameter", undefined],
      [{ type: "course", apex: 0.5, duration: 1 }, "launch.apex", "parameter", 0.5],
      [
        { type: "course", apex: 0.5, start: world(root), end: world(endAbove), travel: "entered" },
        "launch.travel",
        "parameter",
        "entered",
      ],
      [
        { type: "course", apex: 0.5, start: world(root), end: world(endAbove) },
        "launch.apex",
        "parameter",
        0.5,
      ],
      [{ type: "course", duration: -1 }, "launch.duration", "parameter", -1],
    ];
    for (const [course, axis, kind, value] of cases) {
      const refused = prepareFlightCourse(context, course, "launch");
      const finding = readMotionFinding(refused);
      assert.equal(finding.axis, axis, JSON.stringify(course));
      assert.equal(finding.kind, kind, JSON.stringify(course));
      assert.ok(Object.is(finding.value, value), JSON.stringify(course));
    }
  });
});
