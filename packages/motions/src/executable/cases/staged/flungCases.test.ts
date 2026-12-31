import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { playActs } from "../../../internal/test/staging/playActs";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { flungCases } from "./flungCases";

useStageCompiler();

function flight(name: string, id: string) {
  const stage = flungCases().find((one) => one.name === "flung-" + name)!.stage("f-average");
  const body = stage.bodies.find((one) => one.id === id);
  const group = stage.statements.find((one) => one.id === id + " goes");
  assert.ok(body?.start && group?.type === "group");
  const { course } = findStatement(group, "way/goes", "path");
  assert.ok(course.type === "points");
  return { played: playActs(stage), origin: body.start.place, course };
}

test.each([
  ["coin-flipped", "coin", 0.49, 2.4, 0.1, 25],
  ["discus-flies", "discus", 2, 9, 18, 40],
  ["ball-rolls-out", "ball", 4, 0, 0, 24],
] as const)("%s follows one quadratic between two marks through every turn", (name, id, seconds, up, ahead, divisions) => {
  const { played, origin, course } = flight(name, id);
  for (let i = 0; i <= divisions * 4; ++i) {
    const share = i / (divisions * 4);
    const t = seconds * share;
    const { position, rotation } = played.frame(id, null, t, i === divisions * 4 ? "left" : "right");
    const z = id === "ball" ? 2.4 * share * (2 - share) : ahead * t;
    const y = id === "ball" ? 0 : up * t - 9.81 * t * t / 2;
    const start = origin.position;
    assertNear(distanceOf(position, { x: start.x, y: start.y + y, z: start.z + z }), 0, `${id} at ${t}`, 0.001);
    const turn = id === "discus"
      ? AutoMovieGeometryQuaternion.multiply(rotatedBy("y", 3200 * share), rotatedBy("x", -12))
      : rotatedBy("x", id === "coin" ? -1800 * share : z / (0.12 * AutoMovieGeometryQuaternion.DEG2RAD));
    assertNear(AutoMovieGeometryQuaternion.angle(rotation, AutoMovieGeometryQuaternion.multiply(turn, origin.rotation)) / AutoMovieGeometryQuaternion.DEG2RAD, 0, `${id} turn at ${t}`, 0.5);
  }
  assert.equal(course.points.length, 2);
  const attitude = course.attitude;
  assert.ok(attitude?.type === "keyed");
  // Over the unit flight, the quaternion half-angle has speed at most w
  // and constant acceleration of magnitude a. Its fourth derivative in
  // quaternion space has norm at most w^4 + 6 w^2 a + 3 a^2. Hermite's
  // remainder bounds every point, including those between our samples.
  const w = id === "ball" ? 20 : (id === "coin" ? 1800 : 3200) * AutoMovieGeometryQuaternion.DEG2RAD / 2;
  const a = id === "ball" ? 20 : 0;
  const fourth = w * w * w * w + 6 * (w * w) * a + 3 * (a * a);
  // A ball of radius e around a unit quaternion subtends asin(e).
  // Rotations have twice that angle. Keep the signed branch below 180 degrees.
  const spans = Math.ceil(Math.sqrt(Math.sqrt(fourth / (384 * AutoMovieGeometryMath.sin(0.25 * AutoMovieGeometryQuaternion.DEG2RAD)))));
  assert.ok(2 * w / spans < Math.PI);
  assert.equal(attitude.keys.length, spans + 1);
  for (const [index, key] of attitude.keys.entries()) {
    assert.ok(key.at.type === "instant");
    assert.equal(key.at.offset, seconds * (index / spans));
    const rate = id === "ball" ? (1 - index / spans) * 10 / AutoMovieGeometryQuaternion.DEG2RAD : id === "coin" ? -1800 / seconds : 1600;
    assert.ok(key.rate);
    assertNear(Number(key.rate.x), id === "discus" ? 0 : rate, "pitch rate", 1e-10);
    assertNear(Number(key.rate.y), id === "discus" ? rate : 0, "yaw rate", 1e-10);
    assert.equal(key.rate.z, 0);
  }
});

test("the ball follows each of its three flights from release to impact with two marks apiece", () => {
  const { played, origin, course } = flight("ball-bounces", "ball");
  for (const [when, seconds, y, z, up, ahead] of [
    [0, 0.534, 0, 0, 0, 1.2],
    [0.55, 0.815, -1.4, 0.65, 4, 1.1],
    [1.38, 0.612, -1.4, 1.56, 3, 1],
  ] as const) {
    for (let i = 0; i <= 8; ++i) {
      const t = seconds * i / 8;
      const { position } = played.frame("ball", null, when + t, i === 8 ? "left" : "right");
      assertNear(distanceOf(position, {
        x: origin.position.x, y: origin.position.y + y + up * t - 9.81 * t * t / 2, z: origin.position.z + z + ahead * t,
      }), 0, `ball at ${when + t}`, 0.001);
    }
  }
  assert.equal(course.points.length, 6);
});
