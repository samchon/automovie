import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertRelationWindow } from "../../../internal/test/staging/assertRelationWindow";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { playActs } from "../../../internal/test/staging/playActs";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

import { airCases } from "./airCases";

useStageCompiler();

test("each flock rank takes its offset in the earlier heading of the leader", () => {
  const stage = airCases().find(({ name }) => name === "air-flock")!.stage("f-average");
  const played = playActs(stage);
  const root = stage.bodies.find(({ id }) => id === "bird0")?.start?.place;
  assert.ok(root);
  const initial = AutoMovieGeometryQuaternion.inverse(root.rotation);
  assertNear(played.second("bird0 goes/end"), 5, "leader ends", 1e-9);
  assertNear(played.motion.interval.end, 5.2, "last pair catches up", 1e-9);
  // The pigeon measures 0.33 m. The three marks are stated in lengths of the bird.
  for (const [second, x, y, z] of [[1, 0, 0.99, 1.98], [3, 0.99, 2.31, 7.26], [5, 2.64, 2.31, 11.88]] as const) {
    const point = played.frame("bird0", null, second).position;
    assertNear(distanceOf(point, {
      x: root.position.x + x, y: root.position.y + y, z: root.position.z + z,
    }), 0, "leader at " + second, 0.001);
  }
  for (const [index, id, delay, x, z] of [
    [0, "bird1", 0.1, -0.8, -0.7], [1, "bird2", 0.1, 0.8, -0.7],
    [2, "bird3", 0.2, -1.6, -1.4], [3, "bird4", 0.2, 1.6, -1.4],
  ] as const) {
    const path = "flock follows/way/follows" + index;
    assertRelationWindow(played, path, 0, 5.2);
    const offset = played.motion.relations.find(({ statement }) => statement.path.join("/") === path)!.a;
    assert.ok(offset.type === "derived" && offset.rule.type === "offset");
    const earlier = offset.of[0];
    assert.ok(earlier?.type === "derived" && earlier.rule.type === "delayed");
    assert.equal(earlier.rule.seconds, delay);
    assertNear(played.second(id + " goes/end"), 5, "wing beats end", 1e-9);
    for (const second of [0, delay / 2, delay, 1 + delay, 2.5, 3 + delay, 5 + delay, 5.2]) {
      const leader = played.frame("bird0", null, Math.max(0, second - delay));
      const shift = AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.multiply(leader.rotation, initial), { x, y: 0, z });
      const follower = played.frame(id, null, second, second === 5.2 ? "left" : "right");
      assertNear(distanceOf(follower.position, {
        x: leader.position.x + shift.x, y: leader.position.y + shift.y, z: leader.position.z + shift.z,
      }), 0, id + " offset at " + second, 0.001);
      assertNear(AutoMovieGeometryQuaternion.angle(follower.rotation, leader.rotation) / AutoMovieGeometryQuaternion.DEG2RAD, 0, id + " heading at " + second, 0.5);
    }
  }
});

test("listing and replaying one or two flights prepares only the requested arcs", () => {
  const preparations = [0, 0, 0];
  const cases = airCases({
    get aircraft() { ++preparations[0]!; return { radius: 300, degrees: 60, seconds: 6, spans: 6 }; },
    get helicopter() { ++preparations[1]!; return { radius: 120, degrees: 70, seconds: 7, spans: 6 }; },
    get spacecraft() { ++preparations[2]!; return { radius: 2000, degrees: 20, seconds: 8, spans: 3 }; },
  });
  const reads = [preparations.slice()];
  for (const name of ["air-aircraft-pass", "air-helicopter-pass"]) {
    const row = cases.find((one) => one.name === name)!;
    const first = row.stage("f-average");
    reads.push(preparations.slice());
    assert.deepEqual(row.stage("m-average").statements, first.statements);
    reads.push(preparations.slice());
  }
  assert.deepEqual(reads, [[0, 0, 0], [1, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 0]]);
});

test.each([
  ["aircraft-pass", 300, 60, 6, true],
  ["helicopter-pass", 120, 70, 7, true],
  ["spacecraft-orbit", 2000, 20, 8, false],
] as const)("%s keeps the whole arc, heading and bank", (name, radius, angle, seconds, banks) => {
  const stage = airCases().find((one) => one.name === "air-" + name)!.stage("f-average");
  const origin = stage.bodies.find(({ id }) => id === "craft")?.start?.place;
  const group = stage.statements.find(({ id }) => id === "craft goes");
  assert.ok(origin && group?.type === "group");
  const { course } = findStatement(group, "way/goes", "path");
  assert.ok(course.type === "points");
  const radians = angle * AutoMovieGeometryQuaternion.DEG2RAD;
  const spans = Math.ceil(radians * Math.sqrt(Math.sqrt(radius / (384 * 0.001))));
  const h = radians / (2 * spans);
  // The positional Hermite remainder is bounded by R (2h)^4 / 384.
  // In axes at midspan the interpolant's second derivatives are
  // -sin(h)/h and -3u (sin(h)-h cos(h))/h^3, for angular offset |u| <= h.
  // The first differs from -cos(u) by at most h²/3. The second coefficient
  // is a weighted mean of sinc, so the sine error is at most h³/6.
  const bend = h * h / 3 + h * h * h / 6;
  // Velocity is exact at the nearest end. Integrate the curvature error
  // over at most h, then bound the bank by the transverse acceleration error.
  const heading = AutoMovieGeometryMath.asin(h * bend);
  const acceleration = radius * ((radians / seconds) * (radians / seconds));
  const bank = banks ? acceleration * (bend + heading) / STAGE_GRAVITY : 0;
  assert.ok(heading + bank < 0.5 * AutoMovieGeometryQuaternion.DEG2RAD);
  assert.ok(radius * AutoMovieGeometryMath.pow(2 * h, 4) / 384 <= 0.001);
  const played = playActs(stage);
  const roll = banks ? -AutoMovieGeometryMath.atan2(acceleration, STAGE_GRAVITY) / AutoMovieGeometryQuaternion.DEG2RAD : 0;
  for (let i = 0; i <= 8 * spans; ++i) {
    const share = i / (8 * spans);
    const t = share * seconds;
    const turn = AutoMovieGeometryQuaternion.multiply(rotatedBy("y", angle * share), rotatedBy("z", roll));
    const expected = {
      x: origin.position.x + radius * (1 - AutoMovieGeometryMath.cos(radians * share)),
      y: origin.position.y,
      z: origin.position.z + radius * AutoMovieGeometryMath.sin(radians * share),
    };
    for (const side of ["left", "right"] as const) {
      if ((i === 0 && side === "left") || (i === 8 * spans && side === "right")) continue;
      const pose = played.frame("craft", null, t, side);
      assertNear(distanceOf(pose.position, expected), 0, `${name} position at ${t}`, 0.001);
      assertNear(AutoMovieGeometryQuaternion.angle(pose.rotation, AutoMovieGeometryQuaternion.multiply(turn, origin.rotation)) / AutoMovieGeometryQuaternion.DEG2RAD, 0, `${name} attitude at ${t}`, 0.5);
    }
  }
  assert.equal(course.points.length, spans + 1);
});
