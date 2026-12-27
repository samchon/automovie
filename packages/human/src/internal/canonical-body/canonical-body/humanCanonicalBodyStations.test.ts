import { AutoMovieGeometryMath, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanCalibrationRig } from "../../model/humanCalibrationRig";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { humanCanonicalBindOf } from "../canonical-bind/humanCanonicalBindOf";

test("the four fingers of both hands of the T-pose point along the arm, whatever spread the bound hand has", (): void => {
  const rig: ReturnType<typeof humanCalibrationRig> = humanCalibrationRig(humanCanonicalBindOf(HUMAN_TEST_PEOPLE.averageWoman.params).bones, "test");
  assert.ok(rig.success);
  const fingers = rig.value.canonical.filter(({ joint }) => /(Index|Middle|Ring|Little)(Proximal|Intermediate|Distal)$/u.test(joint));
  assert.equal(fingers.length, 24);
  const off: string[] = fingers.flatMap(({ joint, center, toward }): string[] => {
    const along: number = V.dot(V.normalize(V.subtract(toward!, center)), { x: joint.startsWith("left") ? 1 : -1, y: 0, z: 0 });
    return along > 1 - 1e-12 ? [] : [`${joint} by ${(AutoMovieGeometryMath.acos(along) * 180 / Math.PI).toFixed(1)} degrees`];
  });
  assert.deepEqual(off, []);
});
