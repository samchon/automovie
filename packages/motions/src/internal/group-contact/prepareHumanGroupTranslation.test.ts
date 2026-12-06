import type { IAutoMovieMotionHumanPreparedCurve, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { HUMAN_GROUP_FIXED_TRANSLATION_CELL } from "./HUMAN_GROUP_FIXED_TRANSLATION_CELL";
import { prepareHumanGroupTranslation } from "./prepareHumanGroupTranslation";

/** A root moving on two linear spans keyed at 0, 2 and 4 s. */
const SLIDE: IAutoMovieMotionHumanPreparedCurve = {
  times: [0, 2, 4],
  width: 3,
  degree: 1,
  coefficients: [0, 1, 0, 0, 0, 0, 2, 0.5, 0, 0, 0, 0],
};

const minus = (a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });

describe("prepareHumanGroupTranslation", () => {
  test("holds a member without a moving root at the origin in its fixed cell", () => {
    for (const curve of [undefined, { ...SLIDE, times: [0], coefficients: [0, 0, 0] }]) {
      const held = prepareHumanGroupTranslation(curve, 1);
      assert.deepEqual(held.keys, []);
      assert.deepEqual(held.offset(3), { x: 0, y: 0, z: 0 });
      assert.equal(held.cell(3), HUMAN_GROUP_FIXED_TRANSLATION_CELL);
    }
  });

  test("measures the offset from where the root stands at the start second", () => {
    for (const start of [0, 1, 3]) assert.ok(vclose(prepareHumanGroupTranslation(SLIDE, start).offset(start), { x: 0, y: 0, z: 0 }));
  });

  test("differs between two starts by one constant: the root's travel between them", () => {
    const early = prepareHumanGroupTranslation(SLIDE, 0.5);
    const late = prepareHumanGroupTranslation(SLIDE, 2.5);
    const gap: IAutoMovieVector3 = minus(early.offset(0), late.offset(0));
    assert.ok(vclose(gap, early.offset(2.5)));
    for (const t of [0.25, 1.75, 3, 4]) assert.ok(vclose(minus(early.offset(t), late.offset(t)), gap), `${t}`);
  });

  test("keys its cells at the curve's interior keys", () => {
    assert.ok(prepareHumanGroupTranslation(SLIDE, 0).keys.includes(2));
  });
});
