import { assert, test } from "../../../../../../test/src/support/unit";
import { HUMAN_UMBILICAL_PROFILE_DEPTH } from "./HUMAN_UMBILICAL_PROFILE_DEPTH";
import { humanUmbilicalProfileHeight } from "./humanUmbilicalProfileHeight";

test("Umbilical pit is its depth at the centre and closes at its rim", () => {
  assert.equal(humanUmbilicalProfileHeight(0), -HUMAN_UMBILICAL_PROFILE_DEPTH);
  assert.equal(humanUmbilicalProfileHeight(1) + 0, 0);
  assert.equal(humanUmbilicalProfileHeight(1.5) + 0, 0);
  assert.equal(
    humanUmbilicalProfileHeight(0.5),
    -HUMAN_UMBILICAL_PROFILE_DEPTH * 0.75 ** 3,
  );
});
