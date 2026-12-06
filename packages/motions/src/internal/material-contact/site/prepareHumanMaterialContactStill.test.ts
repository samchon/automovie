import type { IAutoMovieMotionHumanPropReader } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanMaterialContactFace } from "../geometry/IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "../geometry/IHumanMaterialContactSite";
import { prepareHumanMaterialContactStill } from "./prepareHumanMaterialContactStill";

const face = (t: number) => ({ t }) as unknown as IHumanMaterialContactFace;
const site = { support: {}, prepareContact: () => undefined, at: face } as unknown as IHumanMaterialContactSite;

test("keeps the moving site when the prop does not rest through the end", () => {
  const reader = { restsThrough: () => false } as unknown as IAutoMovieMotionHumanPropReader;
  assert.equal(prepareHumanMaterialContactStill(reader, site)(1, 2), site);
  assert.equal(prepareHumanMaterialContactStill({} as IAutoMovieMotionHumanPropReader, site)(1, 2), site);
});

test("holds the opening face through the end on a resting prop, and follows the site after it", () => {
  const reader = { restsThrough: () => true } as unknown as IAutoMovieMotionHumanPropReader;
  const still = prepareHumanMaterialContactStill(reader, site)(1, 2);
  assert.deepEqual(still.at(1.5), { t: 1 });
  assert.deepEqual(still.at(2), { t: 1 });
  assert.deepEqual(still.at(3), { t: 3 });
  const opening = face(0.5);
  assert.equal(prepareHumanMaterialContactStill(reader, site)(1, 2, opening).at(1.9), opening);
});
