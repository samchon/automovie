import { AutoMovieCoreFilmTolerance, AutoMovieCoreGravity } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { prepareFlightCoursePush } from "./prepareFlightCoursePush";

const world = (position: IAutoMovieVector3) => ({
  type: "world",
  transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
}) as const;

const g: number = AutoMovieCoreGravity.STANDARD;
const LEAD: number = 0.08;
const SPAN: number = 0.9;
const LIFT: number = 0.05;
const CLOSED_FORM: number = 1e-9;

function near(actual: number, expected: number, tolerance: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: ${actual} differs from ${expected} by more than ${tolerance}`,
  );
}

function raisedAt(ahead: number): number {
  return LIFT - SPAN + Math.sqrt(SPAN * SPAN - ahead * ahead);
}

function flightSeconds(release: IAutoMovieVector3, velocity: IAutoMovieVector3, end: IAutoMovieVector3): number {
  return (
    velocity.y + Math.sqrt(velocity.y * velocity.y + 2 * g * (release.y - end.y))
  ) / g;
}

function assertArrives(
  root: IAutoMovieVector3,
  end: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  ahead: number,
  raised: number,
  seconds: number,
  tolerance: number,
): void {
  const travel: number = Math.hypot(end.x - root.x, end.z - root.z);
  const level: IAutoMovieVector3 = {
    x: (end.x - root.x) / travel,
    y: 0,
    z: (end.z - root.z) / travel,
  };
  const release: IAutoMovieVector3 = {
    x: root.x + level.x * ahead,
    y: root.y + raised,
    z: root.z + level.z * ahead,
  };
  near(release.x + velocity.x * seconds, end.x, tolerance, "arrival x");
  near(
    release.y + velocity.y * seconds - (g * seconds * seconds) / 2,
    end.y,
    tolerance,
    "arrival y",
  );
  near(release.z + velocity.z * seconds, end.z, tolerance, "arrival z");
}

describe("prepareFlightCoursePush", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    context = motionActionContext(body, {});
  });

  test("reaches a direct apex course after the push lead and raised release", () => {
    const root: IAutoMovieVector3 = context.entry.posture.root;
    const end: IAutoMovieVector3 = { x: root.x + 0.6, y: root.y + 0.2, z: root.z + 1.5 };
    const solved = prepareFlightCoursePush(
      context,
      { type: "course", start: world(root), end: world(end), apex: 0.4 },
      "launch",
      LEAD,
      SPAN,
      LIFT,
    );
    assert.ok(solved.success, JSON.stringify(solved.success ? null : solved.errors));
    const { velocity, ahead, raised } = solved.value;
    const levelSpeed: number = Math.hypot(velocity.x, velocity.z);
    near(ahead, levelSpeed * LEAD, CLOSED_FORM, "ahead");
    near(raised, raisedAt(ahead), CLOSED_FORM, "raised");
    near((SPAN - LIFT + raised) ** 2 + ahead ** 2, SPAN ** 2, CLOSED_FORM, "leg span");
    assert.ok(levelSpeed <= SPAN / LEAD + CLOSED_FORM, "leaning speed");
    const release: IAutoMovieVector3 = {
      x: root.x + (0.6 / Math.hypot(0.6, 1.5)) * ahead,
      y: root.y + raised,
      z: root.z + (1.5 / Math.hypot(0.6, 1.5)) * ahead,
    };
    const seconds: number = flightSeconds(release, velocity, end);
    assertArrives(root, end, velocity, ahead, raised, seconds, AutoMovieCoreFilmTolerance.REFINEMENT);
  });

  test("keeps a timed course's duration from the raised release", () => {
    const root: IAutoMovieVector3 = context.entry.posture.root;
    const end: IAutoMovieVector3 = { x: root.x + 0.8, y: root.y + 0.15, z: root.z - 0.6 };
    const duration: number = 0.5;
    const travel: number = Math.hypot(0.8, -0.6);
    const speed: number = travel / (duration + LEAD);
    const ahead: number = speed * LEAD;
    const raised: number = raisedAt(ahead);
    const rise: number = end.y - root.y;
    const expectedY: number = (rise - raised) / duration + (g * duration) / 2;
    const solved = prepareFlightCoursePush(
      context,
      { type: "course", start: world(root), end: world(end), duration },
      "launch",
      LEAD,
      SPAN,
      LIFT,
    );
    assert.ok(solved.success, JSON.stringify(solved.success ? null : solved.errors));
    near(solved.value.ahead, ahead, CLOSED_FORM, "ahead");
    near(solved.value.raised, raised, CLOSED_FORM, "raised");
    near(solved.value.velocity.x, 0.8 / (duration + LEAD), CLOSED_FORM, "velocity x");
    near(solved.value.velocity.y, expectedY, CLOSED_FORM, "velocity y");
    near(solved.value.velocity.z, -0.6 / (duration + LEAD), CLOSED_FORM, "velocity z");
    assertArrives(
      root,
      end,
      solved.value.velocity,
      solved.value.ahead,
      solved.value.raised,
      duration,
      CLOSED_FORM,
    );
  });

  test("keeps the entered level velocity and solves the raised vertical launch", () => {
    const entered: IAutoMovieVector3 = { x: 3, y: 0, z: -1 };
    const local: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { velocity: entered });
    const root: IAutoMovieVector3 = local.entry.posture.root;
    const speed: number = Math.hypot(entered.x, entered.z);
    const ahead: number = speed * LEAD;
    const raised: number = raisedAt(ahead);
    const expectedY: number = Math.sqrt(2 * g * (0.4 - raised));
    const solved = prepareFlightCoursePush(
      local,
      { type: "course", apex: 0.4, travel: "entered" },
      "launch",
      LEAD,
      SPAN,
      LIFT,
    );
    assert.ok(solved.success, JSON.stringify(solved.success ? null : solved.errors));
    assert.equal(solved.value.velocity.x, entered.x);
    assert.equal(solved.value.velocity.z, entered.z);
    near(solved.value.velocity.y, expectedY, CLOSED_FORM, "vertical launch");
    near(solved.value.ahead, ahead, CLOSED_FORM, "ahead");
    near(solved.value.raised, raised, CLOSED_FORM, "raised");
    near(
      root.y + solved.value.raised + (expectedY * expectedY) / (2 * g),
      root.y + 0.4,
      CLOSED_FORM,
      "apex height",
    );
  });

  test("admits the maximal entered level speed that the push legs allow", () => {
    const lead: number = 0.05;
    const maxSpeed: number = SPAN / lead;
    const local: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      { velocity: { x: maxSpeed, y: 0, z: 0 } },
    );
    const solved = prepareFlightCoursePush(
      local,
      { type: "course", apex: 0.4, travel: "entered" },
      "launch",
      lead,
      SPAN,
      LIFT,
    );
    assert.ok(solved.success, JSON.stringify(solved.success ? null : solved.errors));
    assert.ok(Number.isFinite(solved.value.velocity.y));
    assert.ok(Number.isFinite(solved.value.raised));
    assert.ok(solved.value.raised >= LIFT - SPAN - CLOSED_FORM);
    near(solved.value.ahead, SPAN, CLOSED_FORM, "ahead at the leg limit");
  });

  test("keeps a support course's apex launch vertical speed", () => {
    const solved = prepareFlightCoursePush(
      context,
      { type: "course", start: "support", apex: 0.4 },
      "launch",
      LEAD,
      SPAN,
      LIFT,
    );
    assert.ok(solved.success, JSON.stringify(solved.success ? null : solved.errors));
    const expected: number = Math.sqrt(2 * g * 0.4);
    near(solved.value.velocity.y, expected, CLOSED_FORM, "vertical launch");
    assert.equal(solved.value.ahead, 0);
    near(solved.value.raised, LIFT, CLOSED_FORM, "raised");
    near(solved.value.velocity.x, 0, CLOSED_FORM, "level x");
    near(solved.value.velocity.z, 0, CLOSED_FORM, "level z");
  });

  test("refuses a non-positive or non-finite lead with its parameter finding", () => {
    const root: IAutoMovieVector3 = context.entry.posture.root;
    for (const lead of [0, -0.1, Number.NaN]) {
      const refused = prepareFlightCoursePush(
        context,
        { type: "course", start: world(root), end: world(root), apex: 0.4 },
        "launch",
        lead,
        SPAN,
        LIFT,
      );
      assert.ok(!refused.success);
      const finding = refused.errors[0]!;
      assert.equal(finding.kind, "parameter");
      assert.equal(finding.axis, "launch");
      assert.ok(Object.is(finding.value, lead));
      assert.equal(finding.feasible, null);
      assert.equal(finding.location?.filmTime, 0);
    }
  });

  test("refuses an apex the raised release already reaches", () => {
    const root: IAutoMovieVector3 = context.entry.posture.root;
    const refused = prepareFlightCoursePush(
      context,
      { type: "course", start: world(root), end: world(root), apex: 0.01 },
      "launch",
      LEAD,
      SPAN,
      LIFT,
    );
    assert.ok(!refused.success);
    const finding = refused.errors[0]!;
    assert.equal(finding.kind, "reach");
    assert.equal(finding.axis, "launch.apex");
    assert.equal(finding.value, 0.01);
    assert.ok(finding.feasible?.kind === "range");
    assert.ok(typeof finding.feasible.minimum === "number");
    near(finding.feasible.minimum, LIFT, CLOSED_FORM, "apex lower bound");
  });

  test("refuses a course beyond the push legs' reach with the feasible travel range", () => {
    const root: IAutoMovieVector3 = context.entry.posture.root;
    const far: IAutoMovieVector3 = { x: root.x + 100, y: root.y, z: root.z };
    const refused = prepareFlightCoursePush(
      context,
      { type: "course", start: world(root), end: world(far), apex: 0.4 },
      "launch",
      LEAD,
      SPAN,
      LIFT,
    );
    assert.ok(!refused.success);
    const finding = refused.errors[0]!;
    assert.equal(finding.kind, "reach");
    assert.equal(finding.axis, "launch");
    assert.ok(typeof finding.value === "number" && Math.abs(finding.value - 100) < 1e-9);
    assert.ok(
      finding.feasible?.kind === "range" &&
        finding.feasible.maximum !== null &&
        finding.feasible.maximum < 100,
    );
  });

  test("refuses an invalid duration through the course reader", () => {
    const root: IAutoMovieVector3 = context.entry.posture.root;
    const refused = prepareFlightCoursePush(
      context,
      { type: "course", start: world(root), end: world(root), duration: 0 },
      "launch",
      LEAD,
      SPAN,
      LIFT,
    );
    assert.ok(!refused.success);
    const finding = refused.errors[0]!;
    assert.equal(finding.kind, "parameter");
    assert.equal(finding.axis, "launch.duration");
    assert.equal(finding.value, 0);
  });
});
