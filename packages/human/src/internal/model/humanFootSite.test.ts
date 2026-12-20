import assert from "node:assert/strict";

import type { IAutoMovieHumanInput } from "@automovie/interface";
import { test } from "vitest";

import { humanFootSite } from "./humanFootSite";

type Observation = IAutoMovieHumanInput.IObservation;

const ankle: Observation = {
  joint: "leftFoot", source: "fixture", posture: "T", frame: "forward-up-left-mm",
  center: { x: 60, y: 80, z: 120 }, radius: 30,
  foot: {
    heel: { x: 0, y: 0, z: 100 }, heelMiddle: { x: 0, y: 30, z: 120 }, heelBreadth: 60,
    ballMiddle: { x: 180, y: 20, z: 125 }, ballBreadth: 100,
  },
};
const tip: Observation = {
  joint: "leftHalluxDistal", source: "fixture", posture: "T", frame: "left-up-forward-m",
  center: { x: 0.1, y: 0.02, z: 0.21 }, radius: 0.012,
  toward: { x: 0.1, y: 0.02, z: 0.24 },
};

test("heel and ball use measured midpoints independently of a toe pivot or drive", (): void => {
  const observations = [tip, ankle];
  const heel = humanFootSite({ site: "heelLeft", observations });
  const ball = humanFootSite({ site: "ballLeft", observations });
  const sole = humanFootSite({ site: "soleLeft", observations });
  assert.ok(heel.success && ball.success && sole.success);
  assert.equal(heel.value.bone, "leftFoot");
  assert.equal(heel.value.point.y, -0.08);
  assert.equal(heel.value.point.z, -0.06);
  assert.ok(Math.abs(ball.value.point.x - 0.005) < 1e-12);
  assert.ok(Math.abs(ball.value.point.z - 0.12) < 1e-12);
  assert.ok(Math.abs(sole.value.point.z - 0.06) < 1e-12);
  assert.ok(!humanFootSite({ site: "toeLeft", observations }).success);
  assert.ok(!humanFootSite({ site: "heelRight", observations }).success);
  assert.ok(!humanFootSite({ site: "heelLeft", observations: [...observations, ankle] }).success);
  assert.ok(!humanFootSite({ site: "ballLeft", observations: [ankle, { ...tip, source: "" }] }).success);
});

test("the toe rides its own hallux pivot and keeps the distal ring above the floor", (): void => {
  const root: Observation = {
    joint: "leftHalluxProximal", source: "fixture", posture: "T", frame: "left-up-forward-m",
    center: { x: 0.1, y: 0.025, z: 0.18 },
  };
  const toe = humanFootSite({ site: "toeLeft", observations: [root, ankle, tip] });
  assert.ok(toe.success);
  assert.equal(toe.value.bone, "leftToes");
  assert.ok(Math.abs(toe.value.point.z - 0.06) < 1e-12);
  assert.ok(toe.value.point.y < 0 && toe.value.point.y > -root.center.y);
  assert.ok(!humanFootSite({ site: "toeLeft", observations: [root, ankle, { ...tip, radius: 0 }] }).success);
});

test("the instep follows the dorsal tread, with a distinct heel plane and toe pivot", (): void => {
  const subtalar: Observation = { ...ankle, joint: "leftSubtalar" };
  const midfoot: Observation = {
    ...ankle, joint: "leftMidfoot", center: { x: 120, y: 45, z: 120 }, radius: 35,
  };
  const roots = (["Hallux", "Toe2", "Toe3", "Toe4", "Toe5"] as const).map(
    (digit, i): Observation => ({
      ...ankle, joint: `left${digit}Proximal`, center: { x: 180, y: 20, z: 120 + (i - 2) * 15 }, radius: 10,
    }),
  );
  function read(...observations: Observation[]) {
    return humanFootSite({ site: "instepLeft", observations });
  }
  const rows = [ankle, tip, subtalar, ...roots];
  const result = read(midfoot, ...rows);
  assert.deepEqual(humanFootSite({ site: "footTopLeft", observations: [midfoot, ...rows] }), result);
  const higher = read({ ...midfoot, radius: 40 }, ...rows);
  assert.ok(result.success && higher.success);
  const { point, normal, forward, bone } = result.value;
  assert.equal(bone, "leftFoot");
  assert.ok(Math.abs(point.z - 0.06) < 1e-12 && Math.abs(point.x + 0.015) < 1e-12);
  assert.ok(point.y > -0.08 && higher.value.point.y > point.y);
  assert.equal(normal.y, 1);
  assert.equal(forward.z, 1);
  assert.ok(!read(midfoot, ...rows.slice(0, -1)).success);
  assert.ok(!read(midfoot, ...rows, tip).success);
  assert.ok(!read(midfoot, ...rows.slice(1)).success);
});

test("a rotated right foot keeps its own horizontal direction and floor", (): void => {
  const foot: Observation = {
    joint: "rightFoot", source: "fixture", posture: "T", frame: "left-up-forward-m",
    center: { x: -0.3, y: 0.09, z: 0.2 },
    foot: {
      heel: { x: -0.35, y: 0.01, z: 0.2 }, heelMiddle: { x: -0.35, y: 0.04, z: 0.21 }, heelBreadth: 0.07,
      ballMiddle: { x: -0.16, y: 0.03, z: 0.22 }, ballBreadth: 0.09,
    },
  };
  const end: Observation = {
    joint: "rightHalluxDistal", source: "fixture", posture: "T", frame: "left-up-forward-m",
    center: { x: -0.13, y: 0.03, z: 0.2 }, toward: { x: -0.1, y: 0.03, z: 0.2 },
  };
  const ball = humanFootSite({ site: "ballRight", observations: [ankle, foot, end, tip] });
  assert.ok(ball.success && ball.value.forward.x > 0 && ball.value.forward.z === 0);
  assert.ok(Math.abs(ball.value.point.y + 0.08) < 1e-12);
  assert.ok(!humanFootSite({ site: "heelRight", observations: [foot, { ...end, toward: foot.foot!.heel }] }).success);
});
