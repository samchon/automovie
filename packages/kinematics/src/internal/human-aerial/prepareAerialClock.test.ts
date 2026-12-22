import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieMotionHumanFlightCourse as Course, IAutoMovieRigidTransform as Frame } from "@automovie/interface";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareAerialClock } from "./prepareAerialClock";
import { prepareAerialCourse } from "./prepareAerialCourse";

const entry: Frame = { position: { x: 1, y: 2, z: 3 }, rotation: Q.identity() };
const g: number = Gravity.STANDARD;
// Roundoff for metre-scale closed forms, including the inverse drag law.
const tolerance: number = 1e-12;

test("an ascending course keeps its apex, covers the push share and arrives on the descending branch", () => {
  const end = { type: "world", transform: { ...entry, position: { x: 3, y: 3, z: 3 } } } as const;
  const course: Course = { type: "course", start: "support", end, apex: 2 };
  const parts: IHumanAction.Part[] = [
    { type: "flightTakeoff", props: { start: "start", time: "up", feet: "both", launch: course } },
    { type: "flight", props: { start: "up", end: "end", launch: course, land: end, landing: "feet" } },
  ];
  const plan = prepareAerialClock({ entry, parts, pushSeconds: 0.5 });
  assert.ok(plan.success);
  const { origin, exit, launch, velocity, anchors, seconds } = plan.value;
  assert.ok(origin.x > entry.position.x && origin.x < exit.position.x);
  assert.ok(vclose(exit.position, end.transform.position, tolerance));
  assert.ok(nclose(launch.y ** 2 - velocity.y ** 2, 2 * g, tolerance));
  assert.ok(nclose(velocity.y, -Math.sqrt(2 * g), tolerance));
  assert.ok(nclose(anchors.apex!, 2 / Math.sqrt(g), tolerance));
  assert.ok(nclose(velocity.x * seconds, exit.position.x - origin.x, tolerance));
});

test("an operation reads only the measurements its law consumes", () => {
  const calls: string[] = [];
  function clock(launch: Course) {
    return prepareAerialClock({ entry, parts: [{ type: "flight", props: { launch, start: "start", end: "end" } }],
      measure(name) {
        calls.push(name);
        return name === "thigh" ? 0.4 : name === "shank" ? 0.6 : undefined;
      } });
  }
  const timed = clock({ type: "course", duration: 1 });
  assert.ok(timed.success && nclose(timed.value.impact.y, -g / 2, tolerance));
  assert.deepEqual(calls, []);
  const measured = clock({ type: "course", apex: { type: "leg-length", share: 0.5 } });
  assert.ok(measured.success && nclose(measured.value.seconds, 2 / Math.sqrt(g), tolerance));
  assert.deepEqual(calls, ["thigh", "shank"]);
  assert.ok(!clock({ type: "course", duration: 1, apex: 1 }).success);
  assert.ok(!clock({ type: "course", apex: 0.5, end: {
    type: "world", transform: { ...entry, position: { ...entry.position, y: 3 } },
  } }).success);
});

test("the landing plane selects the descending root and checks a full frame separately from height", () => {
  const props = { start: "start", end: "end", launch: { x: 1, y: g, z: 0 },
    land: { type: "world", transform: { ...entry, position: { ...entry.position, y: 2 + 3 * g / 8 } } } } as const;
  const missed = prepareAerialClock({ entry, parts: [{ type: "flight", props }] });
  assert.ok(!missed.success && missed.errors[0]!.kind === "reach");
  const height = prepareAerialClock({ entry, parts: [
    { type: "flight", props: { ...props, landingPlacement: "height" } },
  ] });
  assert.ok(height.success);
  assert.ok(nclose(height.value.seconds, 1.5, tolerance));
  assert.ok(nclose(height.value.velocity.y, -g / 2, tolerance));
});

test("a slope is met where the course crosses its plane, and a part of a turn lands on the feet", () => {
  // A slope of 45 degrees through the takeoff, falling away along +X: y = -x.
  // From rest upward and level at v, x = v t meets y = -g t^2 / 2 at t = 2 v / g.
  const speed = 3;
  const land = { type: "world", transform: { ...entry, rotation: Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(-45) } } as const;
  const plan = prepareAerialClock({ entry, parts: [{ type: "flight", props: { start: "start", end: "end",
    launch: { x: speed, y: 0, z: 0 }, land, landing: "feet", landingPlacement: "height",
    turns: { somersaults: 0.75 } } }] });
  assert.ok(plan.success, plan.success ? undefined : JSON.stringify(plan.errors));
  const { seconds, exit, turns } = plan.value;
  assert.ok(nclose(seconds, (2 * speed) / g, tolerance));
  assert.ok(nclose(exit.position.y - entry.position.y, entry.position.x - exit.position.x, tolerance));
  assert.equal(turns!.somersaults, 0.75);
});

test("a canopy times its opening, its filling and the touchdown, and refuses to land unfilled", () => {
  const height: number = 600;
  const above: Frame = { ...entry, position: { x: 0, y: height, z: 0 } };
  const props = { start: "start", open: "deploy", end: "end", drag: 0.7 };
  function descend(canopy: { height: number; drag: number; inflation: number }, velocity?: { x: number; y: number; z: number }) {
    return prepareAerialClock({ entry: above, measure: () => 75,
      parts: [{ type: "flightFall", props: { ...props, canopy, velocity } }] });
  }
  const canopy = { height: 250, drag: 25, inflation: 2 };
  const plan = descend(canopy, { x: 30, y: 0, z: 0 });
  assert.ok(plan.success);
  const { anchors, seconds, exit, impact, fastest } = plan.value;
  const at = prepareAerialCourse(plan.value)!;
  assert.ok(nclose(at(anchors.deploy!).position.y, canopy.height, 1e-5));
  assert.ok(nclose(anchors.full! - anchors.deploy!, canopy.inflation, tolerance));
  assert.equal(anchors.touchdown, seconds);
  assert.ok(nclose(exit.position.y, 0, 1e-5) && exit.position.x > 30);
  // The full canopy has let the body down to its terminal speed.
  assert.ok(nclose(-impact.y, Math.sqrt(2 * 75 * g / (Air.AIR_DENSITY * 25.7)), 1e-3));
  for (let i: number = 0; i <= 100; ++i) {
    const { velocity } = at((seconds * i) / 100);
    assert.ok(Math.hypot(velocity.x, velocity.y, velocity.z) <= fastest);
  }
  const low = descend({ ...canopy, height: 40 });
  assert.ok(!low.success && low.errors[0]!.kind === "reach");
  const high = descend({ ...canopy, height });
  assert.ok(!high.success && high.errors[0]!.kind === "range");
  const unopened = prepareAerialClock({ entry: above, measure: () => 75,
    parts: [{ type: "flightFall", props: { start: "start", end: "end", canopy } }] });
  assert.ok(!unopened.success && unopened.errors[0]!.kind === "parameter");
});

test("air resistance needs measured mass and lengthens the fall", () => {
  const props = { start: "drop", end: "end", drag: 1 };
  const part = { type: "flightFall", props } as const;
  const missing = prepareAerialClock({ entry, parts: [part] });
  assert.ok(!missing.success && missing.errors[0]!.kind === "reference");
  const fall = prepareAerialClock({ entry, parts: [part], measure: () => 60 });
  assert.ok(fall.success);
  assert.ok(fall.value.seconds > 2 / Math.sqrt(g));
  assert.ok(fall.value.velocity.y < 0 && fall.value.velocity.y > -2 * Math.sqrt(g));
  assert.ok(nclose(fall.value.exit.position.y, 0, tolerance));
});

test("short falls retain the incident speed on either side of terminal velocity", () => {
  // Unit inverse drag length makes terminal speed sqrt(g). During this
  // displacement the fractional speed change is below binary64 resolution.
  const height: number = 1e-17;
  for (const ratio of [0.5, 1, 2, 1e6]) {
    const speed: number = ratio * Math.sqrt(g);
    const plan = prepareAerialClock({
      entry: { ...entry, position: { ...entry.position, y: height } },
      measure: () => Air.AIR_DENSITY,
      parts: [{ type: "flightFall", props: { start: "start", end: "end", drag: 2,
        velocity: { x: 0, y: -speed, z: 0 } } }],
    });
    assert.ok(plan.success);
    assert.ok(nclose(plan.value.seconds * speed / height, 1, tolerance));
    assert.ok(nclose(-plan.value.velocity.y / speed, 1, tolerance));
  }
});

test("a long terminal descent takes distance divided by speed even beyond the exponential range", () => {
  const speed: number = Math.sqrt(g);
  const plan = prepareAerialClock({
    entry: { ...entry, position: { ...entry.position, y: 1000 } },
    measure: () => Air.AIR_DENSITY,
    parts: [{ type: "flightFall", props: { start: "start", end: "end", drag: 2,
      velocity: { x: 0, y: -speed, z: 0 } } }],
  });
  assert.ok(plan.success);
  assert.ok(nclose(plan.value.seconds, 1000 / speed, tolerance));
  assert.ok(nclose(plan.value.velocity.y, -speed, tolerance));
});

test("body-landing glide refuses missing or non-positive friction", () => {
  for (const friction of [0, -0.4, Number.NaN]) {
    const refused = prepareAerialClock({
      entry,
      parts: [
        { type: "flight", props: {
          start: "flight", end: "touchdown", launch: { x: 0, y: 1.5, z: 2 },
          landing: "body", turns: { axis: "sagittal", somersaults: 0.25 },
        } },
        { type: "glide", props: {
          on: { type: "body", part: "rightSide", start: "touchdown", end: "end", friction },
        } },
      ],
    });
    assert.ok(!refused.success);
  }
});
