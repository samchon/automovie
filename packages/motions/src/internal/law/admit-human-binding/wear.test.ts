import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { wear } from "./wear";

describe("wear", () => {
  const target = {
    kind: "point" as const,
    at: { x: 0, y: 1, z: 0 },
    frame: "world" as const,
  };

  test("keeps a link that names its type", () => {
    const link = { type: "bone" as const, bone: "head" as const, slack: 0.01 };
    assert.equal(wear(link), link);
  });

  test("reads a saved link by the field it carries", () => {
    assert.deepEqual(wear({ bone: "head", slack: 0.01 }), {
      bone: "head",
      slack: 0.01,
      type: "bone",
    });
    assert.deepEqual(wear({ target, slack: 0 }), {
      target,
      slack: 0,
      type: "target",
    });
  });
});
