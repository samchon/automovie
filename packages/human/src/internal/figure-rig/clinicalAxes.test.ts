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
        if (max !== 0) continue;
        const free = part === "UpperLeg" ? "abduction" : "twist";
        assert.deepEqual(axes.find(({ id }) => id === free)!.range,
          { least: limits[free]!.min, most: limits[free]!.max });
        if (part === "LowerLeg")
          assert.deepEqual(axes.find(({ id }) => id === "twistFollows")!.range, { least: 0, most: 0 });
      }
});
