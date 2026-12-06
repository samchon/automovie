import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { declares } from "./declares";

describe("declares", () => {
  test("names a source with touch offsets, splits or split lists a chain", () => {
    assert.equal(declares({ touch: [] }), true);
    assert.equal(declares({ splits: [] }), true);
    assert.equal(declares({ pieces: [] }), true);
  });

  test("leaves a source with none of them a four-quarter section", () => {
    assert.equal(declares({}), false);
    assert.equal(declares({ touch: undefined, splits: undefined }), false);
  });
});
