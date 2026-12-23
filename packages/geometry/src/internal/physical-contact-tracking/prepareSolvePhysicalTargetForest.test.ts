import { nclose } from "@automovie/config";
import type { IAutoMoviePhysicalJoint, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareMeasurePhysicalJointLimits } from "../physical-joint-targets/prepareMeasurePhysicalJointLimits";
import { prepareSolvePhysicalTargetForest } from "./prepareSolvePhysicalTargetForest";

const origin: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const tip: IAutoMovieRigidTransform = { ...origin, position: { x: 1, y: 0, z: 0 } };
const hinge: IAutoMoviePhysicalJoint = {
  id: "turn", parent: "base", child: "arm", parentFrame: origin, childFrame: origin,
  axes: [{ axis: "z", channel: "turn", minimum: -Math.PI / 2, maximum: Math.PI / 2,
    stiffness: 1, damping: 1, maximumTorque: 1 }],
};
const end: IAutoMoviePhysicalJoint = {
  id: "end", parent: "arm", child: "tip", parentFrame: tip, childFrame: origin, axes: [],
};
const forest = {
  bones: ["arm"], segments: [{ bone: "base" }, { bone: "arm" }, { bone: "tip" }], joints: [hinge, end],
};
const moment = { targets: { base: origin, arm: origin, tip }, iterations: 24, tolerance: 1e-8 };

test("the fixed forest is indexed once and an accepted goal needs only its measured residual", (): void => {
  let links = 0;
  let measures = 0;
  const solve = prepareSolvePhysicalTargetForest({
    ...forest, joints: [hinge, { ...end, get parent(): string { ++links; return end.parent; } }],
  });
  assert.equal(links, 1);
  function fit(y: number): IAutoMovieRigidTransform {
    const result = solve({ ...moment, measure: (poses) => {
      ++measures;
      return [poses.tip!.position.y - y];
    } });
    assert.ok(result.success);
    const point = result.value.targets.tip!;
    assert.ok(nclose(point.position.y, y, moment.tolerance));
    assert.ok(nclose(Math.hypot(point.position.x, point.position.y), 1, 1e-14));
    return point;
  }
  fit(0);
  assert.equal(measures, 1);
  const positive = fit(0.5);
  fit(-0.5);
  assert.ok(nclose(positive.position.x, Math.sqrt(3) / 2, moment.tolerance));
  assert.ok(nclose(positive.position.y, 0.5, moment.tolerance));
  assert.equal(links, 1);
  assert.equal(tip.position.y, 0);

  // One measured seed, one forward probe and one improving trial.
  measures = 0;
  const step = solve({ ...moment, iterations: 1, measure: (poses) => {
    ++measures;
    return [poses.tip!.position.y - 0.125];
  } });
  assert.ok(step.success && step.value.residual < 0.125);
  assert.equal(measures, 3);
});

test("invalid topology, budgets and incomplete goals fail before any measurement", (): void => {
  const measure = (): never => assert.fail("No residual is defined for a refused target");
  const solve = prepareSolvePhysicalTargetForest(forest);
  for (const change of [
    { iterations: 1.5 }, { iterations: 0 }, { tolerance: 0 }, { tolerance: -1 },
    { targets: { base: origin, arm: origin } },
  ]) {
    const result = solve({ ...moment, ...change, measure });
    assert.ok(!result.success && result.value === null);
  }
  const unknown = prepareSolvePhysicalTargetForest({ ...forest, bones: ["missing"] });
  const cycle = prepareSolvePhysicalTargetForest({ ...forest, joints: [hinge, { ...end, child: "base" }] });
  for (const read of [unknown, cycle]) assert.ok(!read({ ...moment, measure }).success);
});

test("a chain of a hundred hinges with two thousand rows is fitted like a short one", (): void => {
  const count = 100;
  const name = (index: number): string => (index === 0 ? "base" : `link${index}`);
  const segments = Array.from({ length: count + 1 }, (_, index) => ({ ...forest.segments[0]!, bone: name(index) }));
  const joints = Array.from({ length: count }, (_, index) => ({ ...hinge, id: `hinge${index}`, parent: name(index), child: name(index + 1) }));
  const targets = Object.fromEntries(segments.map(({ bone }) => [bone, origin]));
  // Every link turns about the shared origin by its share of one half radian.
  const measure = (poses: Readonly<Record<string, typeof origin>>): number[] => {
    const turned = 2 * Math.atan2(poses[name(count)]!.rotation.z, poses[name(count)]!.rotation.w);
    return Array.from({ length: 2_000 }, () => (turned - 0.5) / 2_000);
  };
  const solve = prepareSolvePhysicalTargetForest({ segments, joints, bones: segments.slice(1).map(({ bone }) => bone) });
  const result = solve({ ...moment, targets, measure, linearize: undefined, iterations: 100, tolerance: 1e-6 });
  assert.ok(result.success && result.value.residual <= 1e-6);
});

test("overflowing row norms and probe slopes never replace the last accepted motor goals", (): void => {
  const solve = prepareSolvePhysicalTargetForest(forest);
  const initial = solve({ ...moment, measure: () => [Number.MAX_VALUE, Number.MAX_VALUE] });
  assert.ok(!initial.success && initial.value === null);
  const measure = (): number[] => [1];
  const badProbe = solve({ ...moment, measure, linearize: () => (_, moved) => moved ? [Number.MAX_VALUE] : [1] });
  const rejected = solve({ ...moment, measure: (poses) => poses.tip!.position.y === 0 ? [1] : [Number.MAX_VALUE, Number.MAX_VALUE],
    linearize: () => (poses) => [1 - poses.tip!.position.y] });
  for (const result of [badProbe, rejected]) {
    assert.ok(!result.success && result.value);
    assert.equal(result.value.residual, 1);
    assert.equal(result.value.targets.tip!.position.y, 0);
  }
});

test("a prepared hinge reads a half turn against its own limit in either quaternion sign", (): void => {
  const read = prepareMeasurePhysicalJointLimits(hinge);
  for (const z of [1, -1]) {
    const result = read(origin, { ...origin, rotation: { x: 0, y: 0, z, w: 0 } });
    assert.ok(nclose(result.find((axis) => axis.axis === "z")!.violation, Math.PI / 2, 1e-14));
    for (const axis of result) if (axis.axis !== "z") assert.equal(axis.violation, 0);
  }
  assert.ok(read(origin, origin).every((axis) => axis.violation === 0));
});
