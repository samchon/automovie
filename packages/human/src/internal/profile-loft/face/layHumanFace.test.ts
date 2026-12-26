import assert from "node:assert/strict";

import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { reflectHumanPoint } from "../reflectHumanPoint";
import { layHumanFace } from "./layHumanFace";

test("facial profiles keep each eye's globe at a fixed symmetric bind", (): void => {
  const { params } = HUMAN_TEST_PEOPLE.smallWoman;
  const measures: ReturnType<typeof humanBodyAnatomyResolve> = humanBodyAnatomyResolve(params);
  const head: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(params, measures);
  const bind: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(params);
  const joints: typeof bind = { ...bind, rightEye: reflectHumanPoint(bind.leftEye!) };
  const eyeGlobe: NonNullable<typeof head.face.eyeGlobe> = { left: { diameter: 24 }, right: { diameter: 26 } };
  const face: typeof head.face = { ...head.face, eyeGlobe, eyePair: { left: head.face.eyePair.left, right: head.face.eyePair.left } };
  const { lids } = layHumanFace(joints, measures, { ...head, face }, []);
  assert.deepEqual(lids.map((lid: typeof lids[number]): number | undefined => lid?.radius), [12, 13]);
  assert.notDeepEqual(lids[0].margin(0.5, "upper"), lids[1]!.margin(0.5, "upper"));
});
