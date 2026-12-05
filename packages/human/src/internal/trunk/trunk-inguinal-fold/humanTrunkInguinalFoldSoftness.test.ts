import { assert, test } from "../../../../../../test/src/support/unit";
import { HUMAN_TRUNK_INGUINAL_FOLD_SAMPLES } from "./HUMAN_TRUNK_INGUINAL_FOLD_SAMPLES";
import { humanTrunkInguinalFoldSoftness } from "./humanTrunkInguinalFoldSoftness";

test("Inguinal fold softness spans its samples of the coarser pitch", () => {
  assert.equal(humanTrunkInguinalFoldSoftness(6, 4), HUMAN_TRUNK_INGUINAL_FOLD_SAMPLES * 6);
  assert.equal(humanTrunkInguinalFoldSoftness(3, 9), HUMAN_TRUNK_INGUINAL_FOLD_SAMPLES * 9);
});
