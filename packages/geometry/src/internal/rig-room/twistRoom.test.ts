import type { IAutoMovieResolvedRig, IAutoMovieRigJointBall } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectRigPose } from "../rig-pose/inspectRigPose";
import { createRigOfJoint } from "../test/createRigOfJoint";
import { roomOf } from "./roomOf";
import { twistRoom } from "./twistRoom";

const samples = [
  { x: -10, y: -10, range: { least: -20, most: 20 } },
  { x: 10, y: -10, range: { least: -10, most: 30 } },
  { x: 0, y: 10, range: { least: 0, most: 40 } },
];

test("interpolates twist ranges by barycentric weights at a sample centre and matches the sample at its corners", () => {
  // The centre has barycentric weights (1/4, 1/4, 1/2) on the three sample points.
  const centre = twistRoom(samples, 0, 0);
  assert.deepEqual(centre.range, { least: 0.25 * -20 + 0.25 * -10 + 0.5 * 0, most: 0.25 * 20 + 0.25 * 30 + 0.5 * 40 });
  assert.ok(Number.isFinite(centre.byX.least) && Number.isFinite(centre.byY.most));
  for (const sample of samples)
    assert.deepEqual(twistRoom(samples, sample.x, sample.y).range, sample.range);
});

test("interpolates analytic reachable-direction slopes and matches finite differences", (): void => {
  const centre = twistRoom(samples, 0, 0);
  // Triangle area 400; barycentric gradients at the centre are
  // (bx,by) = (-0.05,-0.025), (0.05,-0.025), (0,0.05).
  assert.ok(Math.abs(centre.byX.least - 0.5) <= 1e-12 && Math.abs(centre.byX.most - 0.5) <= 1e-12);
  assert.ok(Math.abs(centre.byY.least - 0.75) <= 1e-12 && Math.abs(centre.byY.most - 0.75) <= 1e-12);
  const step: number = 1e-5;
  for (const [x, y] of [[0, 0], [3, -2], [-4, 1]] as const) {
    const at = twistRoom(samples, x, y);
    const dx = twistRoom(samples, x + step, y).range;
    const dy = twistRoom(samples, x, y + step).range;
    for (const key of ["least", "most"] as const) {
      assert.ok(Math.abs((dx[key] - at.range[key]) / step - at.byX[key]) <= 1e-3,
        `dx ${key} at ${x},${y}`);
      assert.ok(Math.abs((dy[key] - at.range[key]) / step - at.byY[key]) <= 1e-3,
        `dy ${key} at ${x},${y}`);
    }
  }
  const edge = twistRoom(samples, 0, -10);
  assert.ok(Math.abs(edge.byX.least - 0.5) <= 1e-12 && Math.abs(edge.byX.most - 0.5) <= 1e-12);
  // On the edge the slopes are those of the triangle that is listed first.
  assert.ok(Math.abs(edge.byY.least - 0.75) <= 1e-12 && Math.abs(edge.byY.most - 0.75) <= 1e-12);
  const outside = twistRoom(samples, 30, -10);
  assert.ok(Math.abs(outside.byX.least) <= 1e-12 && Math.abs(outside.byX.most) <= 1e-12);
  assert.ok(Math.abs(outside.byY.least) <= 1e-12 && Math.abs(outside.byY.most) <= 1e-12);
});

test("keeps the nearest sample range beyond the samples and clamps without jumps", () => {
  const edge = twistRoom(samples, 0, -10);
  assert.deepEqual(edge.range, { least: -15, most: 25 });
  const outside = twistRoom(samples, 30, -10);
  assert.deepEqual(outside.range, { least: -10, most: 30 });
  // Far outside clamps to the same range as the nearest edge point.
  assert.deepEqual(twistRoom(samples, 1e9, -1e9).range, twistRoom(samples, 10, -10).range);
  // Repeated calls are deterministic.
  assert.deepEqual(twistRoom(samples, 3, -2), twistRoom(samples, 3, -2));
});

test("a posed rig room uses the twist range and reachable-direction slopes", (): void => {
  const freedom = { range: { least: -170, most: 170 }, rest: 0 };
  const motion: IAutoMovieRigJointBall = {
    type: "ball", axis: { x: 0, y: -1, z: 0 }, side: { x: 1, y: 0, z: 0 }, x: freedom, y: freedom, twist: freedom,
    twistBySwing: samples.map(({ x, y, range }) => ({ x, y, range })),
  };
  const rig: IAutoMovieResolvedRig = createRigOfJoint(motion,
    (["swing-x", "swing-y", "twist"] as const).map((kind) => ({ motion: kind, least: -170, most: 170 })));
  // Independently specified pose values: centre weights (1/4,1/4,1/2), edge weights
  // (1/2,1/2,0) and outside nearest sample 1. Slopes come from the triangle gradients.
  const cases: readonly {
    x: number; y: number; least: number; most: number;
    slopeX: readonly [number, number]; slopeY: readonly [number, number];
  }[] = [
    { x: 0, y: 0, least: -7.5, most: 32.5, slopeX: [0.5, 0.5], slopeY: [0.75, 0.75] },
    { x: 3, y: -2, least: -7.5, most: 32.5, slopeX: [0.5, 0.5], slopeY: [0.75, 0.75] },
    { x: 0, y: -10, least: -15, most: 25, slopeX: [0.5, 0.5], slopeY: [0.75, 0.75] },
    { x: 30, y: -10, least: -10, most: 30, slopeX: [0, 0], slopeY: [0, 0] },
  ];
  for (const { x, y, least, most, slopeX, slopeY } of cases) {
    const room = roomOf(rig, 2, [x, y, 0]);
    assert.deepEqual([room.least, room.most], [least, most]);
    assert.deepEqual(room.slopes, [
      { coordinate: 0, least: slopeX[0], most: slopeX[1] },
      { coordinate: 1, least: slopeY[0], most: slopeY[1] },
    ]);
  }
  // Settlement keeps interior twists, clamps exterior twists and reports ordered range faults.
  const numberOf = (coordinate: { readonly of: string }): number => coordinate.of === "twist" ? 2 : -1;
  for (const twist of [-7.5, 0, 32.5]) {
    const settled = inspectRigPose(rig, { values: [{ coordinate: { of: "twist" }, value: twist }] }, numberOf);
    assert.equal(settled.values[2], twist);
    assert.deepEqual(settled.faults, []);
  }
  for (const [twist, taken] of [[-8, -7.5], [33, 32.5]] as const) {
    const settled = inspectRigPose(rig, { values: [{ coordinate: { of: "twist" }, value: twist }] }, numberOf);
    assert.equal(settled.values[2], taken);
    assert.deepEqual(settled.faults, [{
      reason: "range", coordinate: { of: "twist" }, value: twist, taken, least: -7.5, most: 32.5, unit: "deg",
    }]);
  }
});

test("projected and followed swing settle twist before ordered pose faults", () => {
  const swing = { range: { least: -10, most: 10 }, rest: 0 };
  const rig = createRigOfJoint({
    type: "ball", axis: { x: 0, y: -1, z: 0 }, side: { x: 1, y: 0, z: 0 },
    x: swing, y: swing, twist: { range: { least: -90, most: 90 }, rest: 0 },
    twistBySwing: samples,
  }, [{ motion: "swing-x", least: -10, most: 10 }, { motion: "swing-y", least: -10, most: 10 },
    { motion: "twist", least: -90, most: 90 }], [{ least: -10, most: 10 }]);
  const numberOf = ({ of }: { of: string }): number => ["x", "y", "twist", "driver"].indexOf(of);
  const row = (of: string, value: number) => ({ coordinate: { of }, value });
  for (const followed of [false, true]) {
    const active: IAutoMovieResolvedRig = followed ? { ...rig, couplings: [
      { type: "table", leader: 3, follower: 1, rows: Float64Array.of(-10, -10, 10, 10) },
    ] } : rig;
    const settled = inspectRigPose(active, { values: [
      row("twist", 0), row("unknown", 1), row(followed ? "driver" : "y", -10), row("twist", 30),
    ] }, numberOf);
    assert.equal(settled.values[2], 25);
    assert.deepEqual(settled.faults.map(({ reason }) => reason), ["name", "range"]);
  }
  const projected = inspectRigPose(rig, { values: [
    row("x", -10), row("y", -10), row("twist", -19),
  ] }, numberOf);
  assert.ok(Math.abs(projected.values[2]! - (-7.5 - 12.5 / Math.SQRT2)) < 1e-12);
  assert.deepEqual(projected.faults.map(({ reason }) => reason), ["shared", "shared", "range"]);
  for (const value of [25 - 2 ** -48, 25, 25 + 2 ** -48]) {
    const answer = inspectRigPose(rig, { values: [row("y", -10), row("twist", value)] }, numberOf);
    assert.equal(answer.values[2], Math.min(value, 25));
    assert.equal(answer.faults.length, value > 25 ? 1 : 0);
  }
});
