import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_ARM_FORM } from "./limb/HUMAN_ARM_FORM";
import type { IHumanLimbForm } from "./limb/IHumanLimbForm";
import { sketchHumanSkin } from "./sketchHumanSkin";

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
