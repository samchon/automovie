import { assert, test } from "../../../../../../test/src/support/unit";
import { prepareSwingShare } from "./prepareSwingShare";

test("prepareSwingShare", async (t) => {
  const share = prepareSwingShare([
    { start: 0, end: 0.25 },
    { start: 0.75, end: 1 },
  ]);

  await t.test("rises from the lift to the next plant", () => {
    assert.equal(share(0.25), 0);
    assert.equal(share(0.5), 0.5);
    assert.equal(share(0.625), 0.75);
  });

  await t.test("holds a planted foot at no swing", () => {
    assert.equal(share(0.125), 0);
    assert.equal(share(0.875), 0);
  });

  await t.test("swings no foot with a single plant", () => {
    assert.equal(prepareSwingShare([{ start: 0, end: 0.5 }])(0.75), 0);
  });
});
