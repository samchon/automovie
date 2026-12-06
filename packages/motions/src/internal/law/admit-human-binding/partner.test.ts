import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { partner } from "./partner";

describe("partner", () => {
  const target = {
    kind: "point" as const,
    at: { x: 0, y: 1, z: 0 },
    frame: "world" as const,
  };

  test("keeps a link that names its type", () => {
    const link = { type: "region" as const, region: "palmLeft" as const, slack: 0.02 };
    assert.equal(partner(link), link);
  });

  test("reads a saved link by the field it carries", () => {
    assert.deepEqual(partner({ region: "palmLeft", slack: 0.02 }), {
      region: "palmLeft",
      slack: 0.02,
      type: "region",
    });
    assert.deepEqual(partner({ target, slack: 0 }), {
      target,
      slack: 0,
      type: "target",
    });
  });
});
