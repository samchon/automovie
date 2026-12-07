import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { catchInterrupts } from "./catchInterrupts";

describe("catchInterrupts", () => {
  test("opens cuts from secured to ballSport, throwObject, stand, and walk, applying optional blend only to sports targets", () => {
    const custom = catchInterrupts(0.12);
    assert.deepEqual(Object.keys(custom).sort(), [
      "ballSport",
      "stand",
      "throwObject",
      "walk",
    ]);
    assert.equal(custom.ballSport![0]!.blend, 0.12);
    assert.equal(custom.throwObject![0]!.blend, 0.12);
    assert.equal(custom.stand![0]!.blend, 0.3);
    assert.equal(custom.walk![0]!.blend, 0.3);
    for (const key of ["ballSport", "throwObject", "stand", "walk"] as const)
      assert.deepEqual(custom[key]![0]!.window, { start: "secured", end: 1 });
  });
});
