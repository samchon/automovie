import { AutoMovieCoreFilmTolerance, AutoMovieCoreGravity } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import type { IFlightRelease } from "./IFlightRelease";
import { planFlight } from "./planFlight";

const g: number = AutoMovieCoreGravity.STANDARD;
const RELEASE: IFlightRelease = {
  position: { x: 1, y: 2, z: 3 },
  velocity: { x: 0.5, y: 2, z: -0.25 },
  lowest: { x: 1, y: 1.9, z: 3 },
};
const AIRBORNE: IAutoMovieMotionHumanFlight.IAirborne<string> = {
  start: "start",
  end: "end",
};

function world(position: IAutoMovieVector3): IAutoMovieMotionHumanFlight.IAirborne<string>["land"] {
  return {
    type: "world",
    transform: {
      position,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}

function near(actual: number, expected: number, tolerance: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: ${actual} differs from ${expected} by more than ${tolerance}`,
  );
}

function dropSeconds(velocityY: number, drop: number): number {
  return (velocityY + Math.sqrt(velocityY * velocityY + 2 * g * drop)) / g;
}

describe("planFlight", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    context = motionActionContext(body, {});
  });

  test("defaults a point flight to its release height and times the return to that level", () => {
    const plan = planFlight(context, AIRBORNE, RELEASE, "flight");
    assert.ok(plan.success);
    const expectedSeconds: number = (2 * RELEASE.velocity.y) / g;
    near(plan.value.seconds, expectedSeconds, 1e-12, "seconds");
    near(plan.value.plane, RELEASE.position.y, 1e-12, "plane");
    near(plan.value.offset.x, 0, 1e-12, "offset x");
    near(plan.value.offset.y, 0, 1e-12, "offset y");
    near(plan.value.offset.z, 0, 1e-12, "offset z");
    near(plan.value.apex!, RELEASE.velocity.y / g, 1e-12, "apex");
  });

  test("defaults a foot landing to the soles' release level", () => {
    const plan = planFlight(
      context,
      { ...AIRBORNE, landing: "feet" },
      RELEASE,
      "flight",
    );
    assert.ok(plan.success);
    const expectedSeconds: number = (2 * RELEASE.velocity.y) / g;
    near(plan.value.seconds, expectedSeconds, 1e-12, "seconds");
    near(plan.value.plane, RELEASE.lowest.y, 1e-12, "plane");
    near(plan.value.offset.x, 0, 1e-12, "offset x");
    near(plan.value.offset.y, RELEASE.position.y - RELEASE.lowest.y, 1e-12, "offset y");
    near(plan.value.offset.z, 0, 1e-12, "offset z");
  });

  test("defaults a turning flight to feet and plans its soles' level", () => {
    const plan = planFlight(
      context,
      { ...AIRBORNE, turns: { somersaults: 1 } },
      RELEASE,
      "flight",
    );
    assert.ok(plan.success);
    near(plan.value.plane, RELEASE.lowest.y, 1e-12, "plane");
    near(plan.value.offset.y, RELEASE.position.y - RELEASE.lowest.y, 1e-12, "offset y");
    near(plan.value.seconds, (2 * RELEASE.velocity.y) / g, 1e-12, "seconds");
  });

  test("meets a lower named landing frame at the ballistic arrival and time", () => {
    const plane: number = 1;
    const seconds: number = dropSeconds(RELEASE.velocity.y, RELEASE.position.y - plane);
    const landing: IAutoMovieMotionHumanFlight.IAirborne<string> = {
      ...AIRBORNE,
      land: world({
        x: RELEASE.position.x + RELEASE.velocity.x * seconds,
        y: plane,
        z: RELEASE.position.z + RELEASE.velocity.z * seconds,
      }),
    };
    const plan = planFlight(context, landing, RELEASE, "flight");
    assert.ok(plan.success, JSON.stringify(plan.success ? null : plan.errors));
    near(plan.value.plane, plane, 1e-12, "plane");
    near(plan.value.seconds, seconds, 1e-9, "seconds");
    near(
      RELEASE.position.y + RELEASE.velocity.y * seconds - (g * seconds * seconds) / 2,
      plane,
      1e-9,
      "ballistic height at the landing time",
    );
  });

  test("accepts a horizontally far landing at its height only and refuses the frame arrival", () => {
    const plane: number = 1;
    const far = world({ x: RELEASE.position.x + 10, y: plane, z: RELEASE.position.z - 10 });
    const heightOnly = planFlight(
      context,
      { ...AIRBORNE, land: far, landingPlacement: "height" },
      RELEASE,
      "flight",
    );
    assert.ok(heightOnly.success, JSON.stringify(heightOnly.success ? null : heightOnly.errors));
    near(heightOnly.value.plane, plane, 1e-12, "plane");
    near(
      heightOnly.value.seconds,
      dropSeconds(RELEASE.velocity.y, RELEASE.position.y - plane),
      1e-9,
      "height-only seconds",
    );
    const refused = planFlight(
      context,
      { ...AIRBORNE, land: far },
      RELEASE,
      "flight",
    );
    assert.ok(!refused.success);
    const finding = refused.errors[0]!;
    assert.equal(finding.kind, "reach");
    assert.equal(finding.axis, "flight.land");
    assert.ok(typeof finding.value === "number" && finding.value > AutoMovieCoreFilmTolerance.SITE);
    assert.ok(
      finding.feasible?.kind === "range" &&
        finding.feasible.maximum === AutoMovieCoreFilmTolerance.SITE,
    );
  });

  test("refuses a landing plane the flight never reaches", () => {
    const refused = planFlight(
      context,
      { ...AIRBORNE, land: world({ x: 1, y: 10, z: 3 }) },
      RELEASE,
      "flight",
    );
    assert.ok(!refused.success);
    const finding = refused.errors[0]!;
    assert.equal(finding.kind, "reach");
    assert.equal(finding.axis, "flight.land");
    assert.equal(finding.value, 10);
  });

  test("refuses unsupported flight declarations and invalid gravity", () => {
    const cases: readonly [IAutoMovieMotionHumanFlight.IAirborne<string>, string, string][] = [
      [{ ...AIRBORNE, landing: "hands" }, "flight.landing", "parameter"],
      [{ ...AIRBORNE, arrival: { shape: { pitch: 0, joints: {} }, held: 0.1 } }, "flight.arrival", "parameter"],
      [{ ...AIRBORNE, lift: 0.1 }, "flight.lift", "parameter"],
      [{ ...AIRBORNE, gravity: -1 }, "flight.gravity", "parameter"],
      [{ ...AIRBORNE, turns: { somersaults: "hipFirst" } }, "flight.turns.somersaults", "parameter"],
    ];
    for (const [props, axis, kind] of cases) {
      const refused = planFlight(context, props, RELEASE, "flight");
      assert.ok(!refused.success, axis);
      assert.equal(refused.errors[0]!.axis, axis);
      assert.equal(refused.errors[0]!.kind, kind);
    }
  });

  test("turns off the apex event when the highest point lies outside the flight", () => {
    const lower = world({ x: 1, y: 1, z: 3 });
    const fastFall: IFlightRelease = {
      ...RELEASE,
      velocity: { x: 0, y: -1, z: 0 },
    };
    const plan = planFlight(
      context,
      { ...AIRBORNE, land: lower, landingPlacement: "height" },
      fastFall,
      "flight",
    );
    assert.ok(plan.success);
    assert.equal(plan.value.apex, undefined);
    const rising: IFlightRelease = {
      ...RELEASE,
      velocity: { x: 4, y: 2, z: 0 },
    };
    const higher = planFlight(
      context,
      { ...AIRBORNE, land: lower, landingPlacement: "height" },
      rising,
      "flight",
    );
    assert.ok(higher.success);
    const apexTime: number = rising.velocity.y / g;
    assert.ok(apexTime < higher.value.seconds);
    near(higher.value.apex!, apexTime, 1e-12, "apex time");
  });
});
