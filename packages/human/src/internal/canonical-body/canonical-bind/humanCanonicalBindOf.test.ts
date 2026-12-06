import type { IAutoMovieHumanCalibrationBone } from "@automovie/interface";

import type { AutoMovieHumanCanonicalBind } from "../../../skeleton/AutoMovieHumanCanonicalBind";
import { F_AVERAGE } from "../../../../../../tooling/test-runner/src/support/people/F_AVERAGE";
import { M_AVERAGE } from "../../../../../../tooling/test-runner/src/support/people/M_AVERAGE";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { humanCanonicalBindOf } from "./humanCanonicalBindOf";

describe("humanCanonicalBindOf", () => {
  const people = [
    ["m-average", M_AVERAGE],
    ["f-average", F_AVERAGE],
  ] as const;

  test("keeps the measured stature", () => {
    for (const [id, person] of people)
      assert.equal(humanCanonicalBindOf(person.params).stature, humanBodyLawPrepareSources(person.params).stature, id);
  });

  test("lists the bind bones parent first under one root", () => {
    for (const [id, person] of people) {
      const bones: IAutoMovieHumanCalibrationBone[] = humanCanonicalBindOf(person.params).bones;
      const seen: Set<string> = new Set();
      for (const bone of bones) {
        assert.ok(bone.parent === null || seen.has(bone.parent), `${id}: ${bone.bone} before ${bone.parent}`);
        assert.ok(!seen.has(bone.bone), `${id}: ${bone.bone} twice`);
        seen.add(bone.bone);
      }
      assert.equal(bones.filter((bone: IAutoMovieHumanCalibrationBone): boolean => bone.parent === null).length, 1, id);
    }
  });

  test("stands each heel plane's point on the floor on its own side", () => {
    for (const [id, person] of people) {
      const { heels }: AutoMovieHumanCanonicalBind.IOutput = humanCanonicalBindOf(person.params);
      assert.deepEqual([heels.left[1], heels.right[1]], [0, 0], id);
      // +Z is left; a symmetric person's heels mirror each other.
      assert.ok(heels.left[2] > 0 && heels.right[2] < 0, id);
      assert.ok(Math.abs(heels.left[2] + heels.right[2]) < 1e-9 && Math.abs(heels.left[0] - heels.right[0]) < 1e-9, id);
    }
  });

  test("offsets the ear ray station above the tragion in the median plane", () => {
    for (const [id, person] of people) {
      const offset: AutoMovieHumanCanonicalBind.IOutput["earRayOffset"] = humanCanonicalBindOf(person.params).earRayOffset;
      assert.equal(offset[2], 0, id);
      assert.ok(offset[1] > 0, id);
    }
  });
});
