import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { HUMAN_JOINT_TURNS } from "../humanoid-rom/HUMAN_JOINT_TURNS";
import { humanJointLimits } from "../humanoid-rom/humanJointLimits";
import { readHumanLegStrength } from "../joint/read-human-joint-strength/readHumanLegStrength";
import { stateHumanSkinRig } from "../skin-rig/stateHumanSkinRig";
import { clinicalAxes } from "./clinicalAxes";
import { figureCouplings } from "./figureCouplings";
import { figureJoints } from "./figureJoints";
import { figureTurn } from "./figureTurn";

test.each([16, 32])("Prepare joint turn rows and directional strengths once per effective range — a clipped knee reads %i bends without converting the source table again", (count) => {
  const results: number[] = [];
  for (const { bone, rows } of HUMAN_JOINT_TURNS) {
    const limits = humanJointLimits()[bone]!;
    const mapped = vi.spyOn(rows, "map");
    try {
      const law = figureTurn(bone, "twist", { ...limits, flexion: { min: 5, max: 121 } })!;
      const start = mapped.mock.calls.length;
      // The final reversal of the measured turn precedes the plateau.
      const bends = [-5, 0, 5, 10, 15, 110, 115, 120, 121, 140];
      const turns = [0, 0, -1.705, -3.41, -4.84, -15.06, -15.025, -14.99, -14.99, -14.99];
      for (let i = 0; i < count; ++i) {
        const j = i % bends.length;
        assert.ok(Math.abs(law.at(bends[j]!) - turns[j]!) < 1e-12);
      }
      assert.deepEqual(law.range, { least: -15.06, most: -1.705 });
      assert.equal(law.coupling!.rows[0]!.leader, 5);
      assert.equal(law.coupling!.rows.at(-1)!.leader, 121);
      results.push(start, mapped.mock.calls.length - start);
    } finally {
      mapped.mockRestore();
    }
  }
  assert.ok(results.length === 4 && results.every((cost, i) => cost <= (i % 2 ? 0 : 1)), JSON.stringify(results));
});

test.each([16, 32])("Prepare joint turn rows and directional strengths once per effective range — the two directions of %i knees use one torque per direction and retain all speed rows", (count) => {
  const limits = humanJointLimits();
  let heights = 0;
  for (let i = 0; i < count; ++i) {
    const bone = i % 2 ? "leftLowerLeg" : "rightLowerLeg";
    const parent = i % 2 ? "leftUpperLeg" : "rightUpperLeg";
    const person = { male: i % 2 === 0, height: 1.65 + i / 100, mass: 58 + i, age: [undefined, 25, 50, 75][i % 4] };
    const joints = figureJoints({
      limits, axes: new Map(),
      solids: [
        { carrier: { bone: parent, parent: null, origin: { x: 0, y: 0, z: 0 } }, shapes: [] },
        { carrier: { bone, parent, origin: { x: 0, y: -0.42, z: 0 } }, shapes: [] },
      ],
      person: { ...person, get height() { ++heights; return person.height; } },
    }, []);
    const { motion } = joints[0]!;
    assert.ok(motion.type === "axes");
    const flexion = motion.axes.find(({ id }) => id === "flexion")!;
    assert.deepEqual(flexion.strength, {
      raising: readHumanLegStrength(person, "kneeFlexion"),
      lowering: readHumanLegStrength(person, "kneeExtension"),
    });
  }
  assert.ok(heights <= 2 * count, String(heights));
});

test.each([16, 32])("the axes and coupling of %i edited knees share one preparation", (count) => {
  const { bone, rows } = HUMAN_JOINT_TURNS[0]!;
  const rest = {
    translation: { x: 0, y: -0.4, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const constraint = { ...humanJointLimits()[bone]!, flexion: { min: 0, max: 110 } };
  const read = () => stateHumanSkinRig({
    skeleton: {
      id: "leg",
      bones: [
        { bone: "thigh", parent: null, rest, constraint: null },
        { bone, parent: "thigh", rest, constraint },
      ],
      helpers: [], follows: [], floors: [],
    },
    jointAxes: {}, restFrames: {}, expressionJoints: [],
  });
  const original = read();
  const mapped = vi.spyOn(rows, "map");
  const costs: number[] = [];
  try {
    for (let i = 0; i < count; ++i) {
      constraint.flexion.max = [110, 0, 115, 130][i % 4]!;
      const start = mapped.mock.calls.length;
      const built = read();
      costs.push(mapped.mock.calls.length - start);
      if (i % 4 === 0) assert.deepEqual(built, original);
      const turn = built.rig.couplings?.find(({ type }) => type === "table");
      if (constraint.flexion.max === 0) {
        assert.equal(turn, undefined);
        continue;
      }
      assert.ok(turn?.type === "table");
      const last = turn.rows.at(-1)!;
      assert.equal(last.leader, constraint.flexion.max);
      assert.ok(Math.abs(last.follower - [-15.06, 0, -15.025, -14.99][i % 4]!) < 1e-12);
    }
  } finally {
    mapped.mockRestore();
  }
  assert.ok(costs.every((cost) => cost <= 1), JSON.stringify(costs));
});

test("a fixed bend keeps the free axes and stops the follower without a one-row table", () => {
  for (const side of ["left", "right"] as const)
    for (const part of ["UpperLeg", "LowerLeg"] as const)
      for (const max of [0, 0.000001, 90]) {
        const bone = `${side}${part}` as const;
        const table = humanJointLimits([{ joint: bone, flexion: { min: 0, max } }]);
        const limits = table[bone]!;
        const axes = clinicalAxes({
          bone, limits, order: ["flexion", "abduction", "twist"],
          restOf: () => 0, directionOf: () => ({ x: 0, y: 1, z: 0 }),
        });
        const couplings = figureCouplings([{ id: bone, mass: null, solids: [] }], table);
        const led = couplings.filter(({ type }) => type === "table");
        assert.equal(led.length, part === "LowerLeg" && max > 0 ? 1 : 0);
        for (const axis of axes) {
          if (axis.rangeBy) assert.ok(max > 0 && axis.rangeBy.rows.length > 1);
          if (axis.id === "flexion") assert.deepEqual(axis.range, { least: 0, most: max });
        }
        if (part === "UpperLeg") {
          const twist = axes.find(({ id }) => id === "twist")!;
          assert.equal(twist.range!.least, -45);
          assert.equal(twist.range!.most, max === 0 ? 45 : 73);
          if (max > 0) {
            assert.deepEqual(twist.rangeBy!.coordinate, { of: bone, axis: "flexion" });
            assert.deepEqual(twist.rangeBy!.rows, [
              { at: 0, least: -45, most: 45 },
              { at: 90, least: -45, most: 73 },
            ]);
          }
        }
        if (max !== 0) continue;
        const free = part === "UpperLeg" ? "abduction" : "twist";
        assert.deepEqual(axes.find(({ id }) => id === free)!.range,
          { least: limits[free]!.min, most: limits[free]!.max });
        if (part === "LowerLeg")
          assert.deepEqual(axes.find(({ id }) => id === "twistFollows")!.range, { least: 0, most: 0 });
      }
});

test("the free turn at a single bend includes the bound posture", (): void => {
  const bone = "rightUpperLeg";
  const limits = humanJointLimits()[bone]!;
  // At half the bend the ceiling lies halfway between 45 and 73 degrees.
  for (const [bend, rest, most] of [[45, 0, 59], [45, 61, 61], [100, 0, 73]] as const) {
    const axes = clinicalAxes({
      bone, limits: { ...limits, flexion: { min: bend, max: bend } },
      order: ["flexion", "twist"],
      restOf: (name) => name === "flexion" ? bend : rest,
      directionOf: (name) => name === "flexion" ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 },
    });
    const twist = axes.find(({ id }) => id === "twist")!;
    assert.equal(twist.rangeBy, undefined);
    assert.equal(twist.rest, rest);
    assert.equal(twist.range!.least, -45);
    assert.equal(twist.range!.most, most);
  }
});
