import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { F1_PARAMETERS } from "../../executable/F1_PARAMETERS";
import { humanCanonicalJointsOf } from "../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { reflectHumanJoints } from "./reflectHumanJoints";

const JOINTS: Readonly<Record<string, AutoMovieVector3Tuple>> = humanCanonicalJointsOf(F1_PARAMETERS);

test("equal sides need no second drawing", (): void => {
  assert.equal(reflectHumanJoints(JOINTS), null);
});

test("a joint that lies elsewhere on the right stands on the left of the mirror", (): void => {
  const [x, y, z] = JOINTS.rightFoot!;
  const mirror: ReturnType<typeof reflectHumanJoints> = reflectHumanJoints({ ...JOINTS, rightFoot: [x, y + 3, z] });
  assert.deepEqual(mirror!.leftFoot, [-x, y + 3, z]);
  assert.deepEqual(mirror!.rightHand, JOINTS.leftHand!.map((place, axis) => (axis ? place : -place)));
  assert.deepEqual(mirror!.neck, JOINTS.neck);
});
