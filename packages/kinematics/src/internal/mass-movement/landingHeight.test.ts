import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { landingHeight } from "./landingHeight";
import { layMassTrack } from "./layMassTrack";
import { prepareLevelFrame } from "./prepareLevelFrame";

const up = { x: 0, y: 1, z: 0 };
const frame = prepareLevelFrame(up);

test.each([-1, 1])("a new pinned hinge keeps room to fold under inward motion in direction %i", (sign) => {
  const bars = [0.42, 0.42] as const;
  const offset = 0.35 * sign;
  const speed = -0.12 * sign;
  const point = { place: { x: 0, y: 0, z: offset }, rate: { x: 0, y: 0, z: speed } };
  const high = Math.sqrt(0.84 ** 2 - offset ** 2);
  const middle: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  };
  const reach = { bars, middle, fixed: true, span: 0.84, branch: 2, bendAcceleration: 10800 };
  const height = landingHeight([reach], [], 0, point, frame, high);
  const cosine = (height * height + offset * offset - bars[0] ** 2 - bars[1] ** 2) / (2 * bars[0] * bars[1]);
  const sine = Math.sqrt(1 - cosine * cosine);
  const rate = offset * speed / (bars[0] * bars[1]);
  assert.ok(height > 0 && height < high);
  const travel = speed * speed / (bars[0] * bars[1] * sine);
  const curvature = rate * rate / sine ** 3;
  const limit = 10800 * Math.PI / 180;
  assert.ok(Math.abs(curvature + travel - limit) < 1e-8);
  assert.ok(cosine * curvature + travel <= limit);
  const limited = { ...reach, bendSpeed: 90 };
  const prior = { middle, fixed: true, span: 1, branch: 2 };
  for (const motion of [point, { ...point, rate: { ...point.rate, z: -speed } }]) {
    const cap = landingHeight([limited], [prior], 0, motion, frame, high);
    const cos = (cap * cap + offset * offset - bars[0] * bars[0] - bars[1] * bars[1]) / (2 * bars[0] * bars[1]);
    assert.ok(Math.abs(Math.abs(rate) / Math.sqrt(1 - cos * cos) - Math.PI / 2) < 1e-10);
    assert.ok(cap < height);
    assert.equal(landingHeight([limited], [reach], 0, motion, frame, high), high);
  }
  const slower = { ...reach, bendAcceleration: reach.bendAcceleration / 2 };
  assert.ok(landingHeight([slower], [], 0, point, frame, high) < height);
  assert.equal(landingHeight([reach], [reach], 0, point, frame, high), high);
  assert.equal(landingHeight([{ ...reach, fixed: false }], [], 0, point, frame, high), high);
  assert.equal(landingHeight([reach], [], 0, point, frame, height / 2), height / 2);
  // Translation with a carrier does not bend the hinge.
  const coefficients = middle.coefficients.slice();
  coefficients[9] = speed;
  const carried = { ...reach, middle: { ...middle, coefficients } };
  assert.equal(landingHeight([carried], [], 0, point, frame, high), high);
});

test.each([-1, 1])("a fast approach of sign %i can still meet the acceleration limit at a right angle", (sign) => {
  const middle: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  };
  const reach = { span: 1, fixed: true, branch: 1, bars: [0.5, 0.5] as const, middle, bendAcceleration: 180 };
  const point = { place: { x: 0.5, y: 0, z: 0 }, rate: { x: sign * 0.75, y: 0, z: 0 } };
  const height = landingHeight([reach], [], 0, point, frame, Math.sqrt(0.75));
  // At 90 degrees the squared speed gives 2.25 rad/s² and the
  // quadratic term in the hinge rate has exactly zero coefficient.
  assert.equal(height, 0.5);
});

test.each([-1, 1])("sideways travel of sign %i needs bend even at zero radial speed", (sign) => {
  const bars = [0.3, 0.4] as const;
  const middle: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  };
  const reach = { span: 0.7, fixed: true, branch: 3, bars, middle, bendAcceleration: 360 };
  const point = { place: { x: 0.1, y: 0, z: 0 }, rate: { x: 0, y: 0, z: sign * 0.5 } };
  const high = Math.sqrt(reach.span * reach.span - 0.01);
  const height = landingHeight([reach], [], 0, point, frame, high);
  assert.ok(height < high);
  const cosine = (height * height + 0.01 - 0.25) / 0.24;
  const acceleration = 0.25 / (0.12 * Math.sqrt(1 - cosine * cosine));
  assert.ok(Math.abs(acceleration - 2 * Math.PI) < 1e-10);
  assert.equal(landingHeight([{ ...reach, fixed: false }], [], 0, point, frame, high), high);
  assert.equal(landingHeight([reach], [reach], 0, point, frame, high), high);
});

test.each([-1, 1])("the height track makes room before a moving pin takes over in direction %i", (sign) => {
  const zero = { x: 0, y: 0, z: 0 };
  const still = { place: zero, rate: zero };
  const span = 0.84;
  const bar = span / 2;
  const offset = sign * 0.35;
  const speed = -sign * 0.12;
  const high = Math.sqrt(span * span - offset * offset);
  const middle: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0.5, 1),
    coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, offset, speed, 0, 0),
  };
  const world = {
    frame, gravity: { ...zero, y: -9.81 }, fall: 9.81, tolerance: 1e-5,
    near: 1e-12, fine: 1e-12, close: 1e-7,
  };
  const contact = {
    moves: null,
    at: {
      relation: 0, normal: up, friction: 1, corners: [zero],
      most: null, share: null, force: null, habit: null, pull: null,
    },
  };
  const track = (bendSpeed: number) => layMassTrack({
    base: null, start: { place: { ...zero, y: high }, rate: zero }, end: null, wants: [],
    stretches: [0, 0.5].map((begin, phase) => ({
      begin, end: begin + 0.5, holders: [], law: "borne" as const, pushes: [], joins: [],
      source: {
        phase, interval: { start: begin, end: begin + 0.5 }, mass: 60, applied: [], inner: null,
        contacts: [contact],
        reaches: phase === 0 ? [] : [{
          span, bars: [bar, bar] as const, middle, fixed: true, branch: 2, bendAcceleration: 10800, bendSpeed,
        }],
      },
    })),
  }, world, () => still, { seconds: [0, 1], read: () => still }, [null, null], () => [], [[], []]);
  // Measure the achieved angle at the common key from the two lengths.
  // The faster hinge is limited by curvature, the slower one by speed.
  const change = Math.abs(offset * speed) / (bar * bar);
  for (const speedLimit of [720, 90]) {
    const fitted = track(speedLimit);
    const before = fitted.read(0.5, "left");
    const after = fitted.read(0.5, "right");
    assert.ok(Math.abs(before.place.y - after.place.y) < 1e-12);
    assert.ok(Math.abs(before.rate.y - after.rate.y) < 1e-12);
    const height = after.place.y;
    assert.ok(height < fitted.read(0.25, "right").place.y && height > 0);
    const cosine = (height * height + offset * offset) / (2 * bar * bar) - 1;
    const sine = Math.sqrt(1 - cosine * cosine);
    const rate = change / sine;
    const curvature = rate * rate / sine;
    assert.ok(rate <= speedLimit * Math.PI / 180 + 1e-9);
    const travel = speed * speed / (bar * bar * sine);
    assert.ok(curvature <= 60 * Math.PI + 1e-8);
    assert.ok(cosine * curvature + travel <= 60 * Math.PI);
    if (speedLimit === 720) assert.ok(Math.abs(curvature + travel - 60 * Math.PI) < 1e-8);
    else assert.ok(Math.abs(rate - Math.PI / 2) < 1e-9);
  }
});
