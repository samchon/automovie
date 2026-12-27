import assert from "node:assert/strict";
import { test } from "vitest";

import { humanJointLimits } from "../humanoid-rom/humanJointLimits";
import { clinicalAxes } from "./clinicalAxes";
import { figureCouplings } from "./figureCouplings";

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
