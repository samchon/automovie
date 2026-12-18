import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreGravity,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanPostureHeading } from "../../../body-kinematics/humanPostureHeading";
import { humanFixtureBody } from "../../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../../test/motions/motionActionContext";
import { admitFlightTurns } from "./admitFlightTurns";
import { prepareFlightTurns } from "./prepareFlightTurns";

const g: number = AutoMovieCoreGravity.STANDARD;
const APEX: number = 0.4;
const AIR: number = (2 * Math.sqrt(2 * g * APEX)) / g;
const SOLVER_TOLERANCE: number =
  (AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180;
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

describe("admitFlightTurns", () => {
  test("defaults twists to zero and the axis to transverse", () => {
    const admitted = admitFlightTurns({ somersaults: -1.5 }, "flight.turns", 2);
    assert.ok(admitted.success);
    assert.equal(admitted.value.somersaults, -1.5);
    assert.equal(admitted.value.twists, 0);
    assert.equal(admitted.value.axis, "transverse");
  });

  test("keeps explicit turns and axis unchanged", () => {
    const turns: IAutoMovieMotionHumanFlight.ITurns = {
      somersaults: 0.25,
      twists: 2,
      axis: "sagittal",
    };
    const admitted = admitFlightTurns(turns, "flight.turns", 0);
    assert.ok(admitted.success);
    assert.equal(admitted.value.somersaults, 0.25);
    assert.equal(admitted.value.twists, 2);
    assert.equal(admitted.value.axis, "sagittal");
  });

  test("refuses unsupported and non-finite counts with the authored axis and offset", () => {
    const cases: readonly [IAutoMovieMotionHumanFlight.ITurns, string, unknown][] = [
      [{ somersaults: "hipFirst" }, "flight.turns.somersaults", "hipFirst"],
      [{ somersaults: Number.NaN }, "flight.turns.somersaults", Number.NaN],
      [{ somersaults: Number.POSITIVE_INFINITY }, "flight.turns.somersaults", Number.POSITIVE_INFINITY],
      [{ somersaults: 0, twists: Number.NaN }, "flight.turns.twists", Number.NaN],
      [{ somersaults: 0, twists: Number.NEGATIVE_INFINITY }, "flight.turns.twists", Number.NEGATIVE_INFINITY],
    ];
    for (const [turns, axis, value] of cases) {
      const refused = admitFlightTurns(turns, "flight.turns", 4.5);
      assert.ok(!refused.success);
      const finding = refused.errors[0]!;
      assert.equal(finding.kind, "parameter");
      assert.equal(finding.axis, axis);
      assert.ok(Object.is(finding.value, value));
      assert.equal(finding.feasible, null);
      assert.equal(finding.location?.filmTime, 4.5);
      assert.ok(finding.reason.length > 0 && finding.fix.length > 0);
    }
  });
});

describe("prepareFlightTurns", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    context = motionActionContext(body, {});
  });

  function prepared(
    turns: IAutoMovieMotionHumanFlight.ITurns,
    action: IAutoMovieMotionHumanActionContext = context,
  ): (time: number) => IAutoMovieQuaternion {
    const posture: IAutoMovieMotionHumanPosture = action.entry.posture;
    const result = prepareFlightTurns(
      action,
      turns,
      posture,
      () => posture.joints,
      0,
      AIR,
      "flight.turns",
    );
    assert.ok(result.success, JSON.stringify(result.success ? null : result.errors));
    return result.value.orientation;
  }

  function assertEndRotation(
    turns: IAutoMovieMotionHumanFlight.ITurns,
    expected: IAutoMovieQuaternion,
  ): void {
    const orientation = prepared(turns);
    const heading = materialHeading(context);
    const start = orientation(0);
    assert.ok(
      AutoMovieCoreQuaternion.angle(start, heading) <= SOLVER_TOLERANCE,
      `start orientation differs from the release heading`,
    );
    const end = orientation(AIR);
    const relative = AutoMovieCoreQuaternion.multiply(
      AutoMovieCoreQuaternion.inverse(heading),
      end,
    );
    const miss = AutoMovieCoreQuaternion.angle(relative, expected);
    assert.ok(
      miss <= 4 * SOLVER_TOLERANCE,
      `${JSON.stringify(turns)} misses its requested attitude by ${miss} rad`,
    );
    const middle = orientation(AIR / 2);
    assert.ok(
      AutoMovieCoreQuaternion.angle(start, middle) > 0.05,
      "the body turns through the middle of the flight",
    );
    assert.ok(
      AutoMovieCoreQuaternion.angle(middle, end) > 0.05,
      "the body has not already reached its final attitude at mid-flight",
    );
  }

  test("completes a transverse quarter somersault forward about the lateral axis", () => {
    assertEndRotation(
      { somersaults: 0.25 },
      AutoMovieCoreQuaternion.prepareAxisAngle(X)(90),
    );
  });

  test("completes a sagittal quarter somersault toward the performer's left", () => {
    // ITurns defines a positive sagittal somersault toward the performer's
    // left. On the canonical +X left, +Y up and +Z forward axes, the
    // right-handed quarter turn about -Z carries +Y to +X.
    const expected = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: -1 })(90);
    assertEndRotation({ somersaults: 0.25, axis: "sagittal" }, expected);
  });

  test("completes a positive quarter twist to the left about the long axis", () => {
    // A positive right-handed turn about +Y carries forward +Z toward left +X.
    assertEndRotation(
      { somersaults: 0, twists: 0.25 },
      AutoMovieCoreQuaternion.prepareAxisAngle(Y)(90),
    );
  });

  test("returns the take-off attitude after a whole somersault", () => {
    const orientation = prepared({ somersaults: 1 });
    const heading = materialHeading(context);
    assert.ok(
      AutoMovieCoreQuaternion.angle(orientation(AIR), heading) <= 4 * SOLVER_TOLERANCE,
      "a whole somersault ends at the take-off attitude",
    );
    assert.ok(
      AutoMovieCoreQuaternion.angle(orientation(AIR / 2), heading) > 0.05,
      "the attitude passes through another orientation mid-flight",
    );
  });

  test("refuses an invalid turn before evaluating the live joint reader", () => {
    let evaluated: number = 0;
    const refused = prepareFlightTurns(
      { ...context, offset: 1.25 },
      { somersaults: 1, twists: Number.POSITIVE_INFINITY },
      context.entry.posture,
      () => {
        ++evaluated;
        return context.entry.posture.joints;
      },
      0,
      AIR,
      "flight.turns",
    );
    assert.ok(!refused.success);
    assert.equal(evaluated, 0);
    const finding = refused.errors[0]!;
    assert.equal(finding.kind, "parameter");
    assert.equal(finding.axis, "flight.turns.twists");
    assert.equal(finding.location?.filmTime, 1.25);
  });
});

function materialHeading(context: IAutoMovieMotionHumanActionContext): IAutoMovieQuaternion {
  return humanPostureHeading(context.entry.posture);
}
