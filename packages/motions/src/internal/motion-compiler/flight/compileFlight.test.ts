import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieCoreKernelError } from "@automovie/core";
import type {
  IAutoMovieMotionFlightBounce,
  IAutoMovieMotionFlightContinuation,
  IAutoMovieMotionFlightLaunch,
  IAutoMovieMotionFlightPlane,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { compileFlightContinuation } from "./compileFlightContinuation";
import { compileFlightImpact } from "./compileFlightImpact";
import { compileFlightLaunch } from "./compileFlightLaunch";
import { projectFlightImpact } from "./projectFlightImpact";
import { projectFlightLaunch } from "./projectFlightLaunch";

describe("sports ball on a translating practice floor", (): void => {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const launch: IAutoMovieMotionFlightLaunch = {
    origin: { ...zero, y: 17 / 8 },
    velocity: zero,
    gravity: { ...zero, y: -2 },
    radius: 1 / 8,
    scope: { start: 4, end: 6 },
  };
  const floor: IAutoMovieMotionFlightPlane = {
    id: "floor",
    point: zero,
    normal: { ...zero, y: 1 },
    velocity: { ...zero, y: 1 },
  };
  const bounce: IAutoMovieMotionFlightBounce = {
    restitution: 1 / 2,
    friction: 0,
    gyration: 2 / 3,
  };

  test("keeps the centre and both world rates at the same film instant", (): void => {
    const leg: ReturnType<typeof compileFlightLaunch> = compileFlightLaunch(launch);
    assert.ok(leg.success);
    const reader: ReturnType<typeof projectFlightLaunch> = projectFlightLaunch(leg.value);
    const fixed: ReturnType<typeof compileFlightImpact> = compileFlightImpact(leg.value, { ...floor, velocity: zero });
    assert.ok(fixed.success && fixed.value !== null);
    // The first film sample on or inside the floor can be one ulp after
    // the rounded sum. The immediately preceding sample is still outside.
    assert.ok(reader.at(fixed.value.time).position.y <= launch.radius);
    assert.ok(reader.at(fixed.value.time - 4 * Number.EPSILON).position.y > launch.radius);
    const moving: ReturnType<typeof compileFlightImpact> = compileFlightImpact(leg.value, floor);
    assert.ok(moving.success && moving.value !== null);
    const copy: ReturnType<typeof compileFlightContinuation> = compileFlightContinuation({ ...moving.value }, bounce);
    assert.ok(!copy.success && copy.errors[0]?.axis === "impact");
    const hit: ReturnType<typeof projectFlightImpact> = projectFlightImpact(moving.value);
    assert.ok(hit !== null);
    assert.equal(hit.time, 5);
    assert.equal(hit.before.position.y, 9 / 8);
    assert.equal(hit.before.velocity.y, -2);
    assert.equal(hit.point.y, 1);
    assert.equal(reader.at(hit.time).position.y, hit.before.position.y);
    hit.before.position.y = 0;
    hit.normal.y = 0;
    const outgoing: ReturnType<typeof compileFlightContinuation> = compileFlightContinuation(moving.value, bounce);
    assert.ok(outgoing.success);
    const arc: IAutoMovieMotionFlightContinuation = outgoing.value;
    assert.equal(arc.after.position.y, 9 / 8);
    assert.equal(arc.at(5).velocity.y, 5 / 2);
    assert.equal(arc.at(5.5).position.y, 17 / 8);
    assert.equal(arc.at(4.5).velocity.y, 0);
    assert.equal(arc.at(6).velocity.y, 1 / 2);
    assert.equal(arc.at(7).velocity.y, 0);
    assert.equal(arc.at(5).velocity.y, 5 / 2);
  });

  test("uses material velocity at contact and stops before a second bounce", (): void => {
    const leg: ReturnType<typeof compileFlightLaunch> = compileFlightLaunch({ ...launch, scope: { start: 0, end: 3 } });
    assert.ok(leg.success);
    const velocity: IAutoMovieVector3 = { x: 1, y: 1, z: 0 };
    const hit: ReturnType<typeof compileFlightImpact> = compileFlightImpact(leg.value, { ...floor, velocity });
    assert.ok(hit.success && hit.value !== null);
    velocity.x = 0;
    const arc: ReturnType<typeof compileFlightContinuation> = compileFlightContinuation(hit.value, { ...bounce, friction: 1 });
    assert.ok(arc.success);
    assert.equal(arc.value.interval.end, 5 / 2);
    // At the next contact the platform is at y = 5/2, the ball is
    // approaching again, and all later reads hold that last position.
    assert.equal(arc.value.at(5 / 2).position.y, 21 / 8);
    assert.equal(arc.value.at(5 / 2).velocity.y, -1 / 2);
    assert.equal(arc.value.at(5 / 2 + 2 * Number.EPSILON).velocity.y, 0);
    assert.equal(arc.value.at(3).position.y, 21 / 8);
    const vx: number = arc.value.after.velocity.x;
    // At most four binary64 roundings in the split into translation and spin.
    assert.ok(nclose(vx, 2 / 5, 4 * Number.EPSILON));
    assert.ok(nclose(vx + launch.radius * arc.value.spin.z, 1, 4 * Number.EPSILON));
  });

  test("a shared translation preserves relative contact time, speed and spin", (): void => {
    const drift: IAutoMovieVector3 = { x: -2, y: 3, z: 4 };
    const leg: ReturnType<typeof compileFlightLaunch> = compileFlightLaunch({ ...launch, velocity: drift });
    assert.ok(leg.success);
    const hit: ReturnType<typeof compileFlightImpact> = compileFlightImpact(leg.value, {
      ...floor, velocity: { x: -1, y: 4, z: 4 },
    });
    assert.ok(hit.success && hit.value !== null);
    assert.equal(hit.value.time, 5);
    assert.ok(vclose(hit.value.point, { x: -2, y: 4, z: 4 }, 0));
    const arc: ReturnType<typeof compileFlightContinuation> = compileFlightContinuation(hit.value, { ...bounce, friction: 1 });
    assert.ok(arc.success);
    // The belt solution translated by drift has one final world-frame sum.
    const tolerance: number = 8 * Number.EPSILON;
    assert.ok(vclose(arc.value.after.velocity, { x: -8 / 5, y: 11 / 2, z: 4 }, tolerance));
    assert.ok(vclose(arc.value.spin, { x: 0, y: 0, z: 24 / 5 }, tolerance));
  });

  test("bounds an oblique entry despite an inexact relative velocity", (): void => {
    const leg: ReturnType<typeof compileFlightLaunch> = compileFlightLaunch({
      origin: { ...zero, y: 2 },
      velocity: { ...zero, y: -2.3 },
      gravity: zero,
      radius: 0.1,
      scope: { start: 0, end: 1 },
    });
    assert.ok(leg.success);
    const hit: ReturnType<typeof compileFlightImpact> = compileFlightImpact(leg.value, {
      ...floor, normal: { x: 0.6, y: 0.8, z: 0 }, velocity: { ...zero, y: 0.1 },
    });
    assert.ok(hit.success && hit.value !== null);
    // A vertical clearance of 1/8 gives 1/10 normal clearance on this
    // 3-4-5 ramp. The drop of 15/8 at 12/5 m/s takes 25/32 s. Enclose
    // decimal conversion, directed velocity rounding and the final time.
    assert.ok(nclose(hit.value.time, 25 / 32, 4 * Number.EPSILON));
    // The lower speed bound is 2.4 - 1.2 * 2^-51. Its entry lies
    // between the first and second binary64 successors of 25/32.
    // Publishing only the lower-gap witness would be one ulp early.
    assert.equal(hit.value.time, 25 / 32 + Number.EPSILON);
    const arc: ReturnType<typeof compileFlightContinuation> = compileFlightContinuation(hit.value, bounce);
    assert.ok(arc.success);
    // Frictionless rebound adds 2.88 m/s along the unit normal.
    assert.ok(vclose(arc.value.after.velocity, { x: 1.728, y: 0.004, z: 0 }, 8 * Number.EPSILON));
    // Tangential roundoff must not manufacture normal separation at zero restitution.
    const sliding: ReturnType<typeof compileFlightContinuation> = compileFlightContinuation(hit.value, { ...bounce, restitution: 0 });
    assert.ok(!sliding.success && sliding.errors[0]?.cause === "departure");
  });

  test("rejects an opening touch, an overlap and a sustained contact", (): void => {
    for (const y of [0, launch.radius]) {
      const leg: ReturnType<typeof compileFlightLaunch> = compileFlightLaunch({
        ...launch,
        origin: { ...zero, y },
        velocity: { ...zero, y: 2 },
      });
      assert.ok(leg.success);
      const hit: ReturnType<typeof compileFlightImpact> = compileFlightImpact(leg.value, floor);
      assert.ok(hit.success && hit.value !== null);
      assert.equal(hit.value.time, launch.scope.start);
      assert.equal(compileFlightContinuation(hit.value, bounce).success, false);
    }
    const leg: ReturnType<typeof compileFlightLaunch> = compileFlightLaunch(launch);
    assert.ok(leg.success);
    const hit: ReturnType<typeof compileFlightImpact> = compileFlightImpact(leg.value, floor);
    assert.ok(hit.success && hit.value !== null);
    assert.equal(compileFlightContinuation(hit.value, { ...bounce, restitution: 0 }).success, false);
    assert.equal(compileFlightContinuation(hit.value, { ...bounce, gyration: 1 }).success, false);
    const invalid: ReturnType<typeof compileFlightContinuation> = compileFlightContinuation(hit.value, {
      restitution: 2, friction: -1, gyration: 0,
    });
    assert.ok(!invalid.success);
    assert.deepEqual(invalid.errors.map((error: IAutoMovieCoreKernelError): string => error.axis), ["restitution", "friction", "gyration"]);
  });

  test("refuses an approaching penetration and a grazing touch independently", (): void => {
    // The second gap is (t-1)^2. Both sides of the minimum are clear.
    for (const [type, y, speed, acceleration] of [
      ["overlap", 1 / 16, -1, 0], ["tangent", 9 / 8, -2, 2],
    ] as const) {
      const leg: ReturnType<typeof compileFlightLaunch> = compileFlightLaunch({
        ...launch, origin: { ...zero, y },
        velocity: { ...zero, y: speed }, gravity: { ...zero, y: acceleration },
      });
      assert.ok(leg.success);
      const hit: ReturnType<typeof compileFlightImpact> = compileFlightImpact(leg.value, { ...floor, velocity: zero });
      assert.ok(hit.success && hit.value !== null);
      assert.equal(hit.value.type, type);
      assert.equal(hit.value.time, type === "overlap" ? 4 : 5);
      assert.equal(hit.value.before.velocity.y, type === "overlap" ? -1 : 0);
      const refused: ReturnType<typeof compileFlightContinuation> = compileFlightContinuation(hit.value, bounce);
      assert.ok(!refused.success && refused.errors[0]?.cause === "departure");
    }
  });

  test("distinguishes a closing touch from an interior hit rounded to closing", (): void => {
    const start: number = 2 ** 20;
    for (const advance of [0, 2 ** -35]) {
      // A film ulp here is 2^-32 s. The early hit lies one eighth of
      // that ulp before closing, well inside the spatial tolerance.
      const leg: ReturnType<typeof compileFlightLaunch> = compileFlightLaunch({
        ...launch, origin: { ...zero, y: 9 / 8 - advance },
        velocity: { ...zero, y: -1 }, gravity: zero,
        scope: { start, end: start + 1 },
      });
      assert.ok(leg.success);
      const hit: ReturnType<typeof compileFlightImpact> = compileFlightImpact(leg.value, { ...floor, velocity: zero });
      if (advance === 0) assert.ok(hit.success && hit.value?.time === start + 1);
      else assert.ok(!hit.success && hit.errors[0]?.axis === "contact.time");
    }
  });

  test("refuses a film clock that jumps over an entire ball diameter", (): void => {
    const start: number = 2 ** 52;
    const leg: ReturnType<typeof compileFlightLaunch> = compileFlightLaunch({
      ...launch, origin: { ...zero, y: 5 / 8 },
      velocity: { ...zero, y: -1 }, gravity: zero,
      scope: { start, end: start + 2 },
    });
    assert.ok(leg.success);
    // The physical hit occurs at 0.5 s. Here a film ulp is a whole second.
    const hit: ReturnType<typeof compileFlightImpact> = compileFlightImpact(leg.value, { ...floor, velocity: zero });
    assert.ok(!hit.success && hit.errors[0]?.cause === "resolution");
  });

  test("zero restitution permits gravity to separate a ball from an overhead surface", (): void => {
    const leg: ReturnType<typeof compileFlightLaunch> = compileFlightLaunch({
      ...launch,
      origin: { ...zero, y: -launch.radius },
      velocity: { ...zero, y: 1 },
    });
    assert.ok(leg.success);
    const impact: ReturnType<typeof compileFlightImpact> = compileFlightImpact(leg.value, {
      ...floor, normal: { ...zero, y: -1 }, velocity: zero,
    });
    assert.ok(impact.success && impact.value !== null);
    const arc: ReturnType<typeof compileFlightContinuation> = compileFlightContinuation(impact.value, { ...bounce, restitution: 0 });
    assert.ok(arc.success);
    assert.equal(arc.value.after.velocity.y, 0);
    assert.equal(arc.value.at(5).position.y, -9 / 8);
  });

  test("reports independent physical input failures before querying contact", (): void => {
    const bad: ReturnType<typeof compileFlightLaunch> = compileFlightLaunch({
      ...launch,
      origin: { ...zero, z: NaN },
      velocity: { ...zero, x: Infinity },
      radius: 0,
      scope: { start: 1, end: 0 },
    });
    assert.ok(!bad.success);
    assert.deepEqual(bad.errors.map((error: IAutoMovieCoreKernelError): string => error.axis), [
      "origin.z", "velocity.x", "radius", "scope.end",
    ]);
    const valid: ReturnType<typeof compileFlightLaunch> = compileFlightLaunch(launch);
    assert.ok(valid.success);
    const invalid: ReturnType<typeof compileFlightImpact> = compileFlightImpact(valid.value, {
      id: "", point: { ...zero, y: NaN }, normal: zero, velocity: { ...zero, z: -Infinity },
    });
    assert.ok(!invalid.success);
    assert.deepEqual(invalid.errors.map((error: IAutoMovieCoreKernelError): string => error.axis), [
      "id", "point.y", "normal", "velocity.z",
    ]);
  });

  test("distinguishes a moving-away miss from a rounded closing touch", (): void => {
    const leg: ReturnType<typeof compileFlightLaunch> = compileFlightLaunch({
      ...launch,
      origin: { ...zero, y: 9 / 8 },
      velocity: { ...zero, y: -1 },
      gravity: zero,
      scope: { start: 0, end: 1 },
    });
    assert.ok(leg.success);
    const miss: ReturnType<typeof compileFlightImpact> = compileFlightImpact(leg.value, { ...floor, velocity: { ...zero, y: -1 } });
    assert.ok(miss.success);
    assert.equal(miss.value, null);
    const ambiguous: ReturnType<typeof compileFlightImpact> = compileFlightImpact(leg.value, {
      ...floor,
      velocity: { ...zero, y: -(2 ** -55) },
    });
    assert.ok(!ambiguous.success);
    assert.equal(ambiguous.errors[0]!.cause, "resolution");
  });
});
