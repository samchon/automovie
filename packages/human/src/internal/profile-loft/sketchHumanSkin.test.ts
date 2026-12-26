import assert from "node:assert/strict";
import type { IAutoMovieHumanParts } from "@automovie/interface";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_ARM_FORM } from "./limb/HUMAN_ARM_FORM";
import type { IHumanLimbForm } from "./limb/IHumanLimbForm";
import { sketchHumanSkin } from "./sketchHumanSkin";

for (const person of ["smallWoman", "largeMan"] as const)
  test(`ear profiles share the hollow and leave unrelated sketches unchanged, ${person}`, (): void => {
    const { params } = HUMAN_TEST_PEOPLE[person];
    const measures = humanBodyAnatomyResolve(params);
    const joints = humanCanonicalJointsOf(params);
    const head = humanHeadAnatomyResolve(params, measures);
    const sketch = (ears?: IAutoMovieHumanParts["ears"]) =>
      sketchHumanSkin(joints, measures, head, undefined, undefined, { ears }).sketches;
    const custom = { factory: "outline", revision: "1", reach: [1, 0.9, 1.1, 1] };
    const base = sketch();
    const right = sketch({ right: custom });
    const left = sketch({ left: custom });
    const both = sketch({ left: custom, right: structuredClone(custom) });
    for (const name of ["ear", "earHollow"]) {
      assert.deepEqual(right[name], base[name]);
      assert.deepEqual(left[name + ".right"], base[name]);
      assert.notDeepEqual(left[name], base[name]);
      assert.deepEqual(right[name + ".right"], left[name]);
      assert.deepEqual(both[name], left[name]);
      assert.ok(!Object.hasOwn(both, name + ".right"));
    }
    for (const [name, original] of Object.entries(base))
      if (name !== "ear" && name !== "earHollow")
        for (const changed of [left, right, both])
          assert.deepEqual(changed[name], original);
  });

test("custom part form overrides change the overridden sketch while omitted parts keep defaults", (): void => {
  const { params } = HUMAN_TEST_PEOPLE.averageWoman;
  const measures = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const head = humanHeadAnatomyResolve(params, measures);

  const baseline = sketchHumanSkin(joints, measures, head);
  const customArm: IHumanLimbForm = {
    ...HUMAN_ARM_FORM,
    swellings: {},
  };
  const overridden = sketchHumanSkin(joints, measures, head, undefined, {
    arm: customArm,
  });

  assert.notDeepEqual(overridden.sketches.arm!.rows, baseline.sketches.arm!.rows);
  assert.deepEqual(overridden.sketches.trunk!.rows, baseline.sketches.trunk!.rows);
  assert.deepEqual(overridden.sketches.leg!.rows, baseline.sketches.leg!.rows);
  assert.deepEqual(overridden.sketches.head!.rows, baseline.sketches.head!.rows);
});
