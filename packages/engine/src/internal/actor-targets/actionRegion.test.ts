import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { actionRegion } from "./actionRegion";

describe("actionRegion", (): void => {
  test("keeps an authored region", (): void => {
    assert.equal(actionRegion({ verb: "gesture", kind: "nod", region: "upperBody" } as never), "upperBody");
  });

  test("reads a gesture's kind before its verb default", (): void => {
    assert.equal(actionRegion({ verb: "gesture", kind: "nod" } as never), "head");
    assert.equal(actionRegion({ verb: "gesture", kind: "wave" } as never), "upperBody");
  });

  test("falls back to the verb default, then the full body", (): void => {
    assert.equal(actionRegion({ verb: "lookAt" } as never), "head");
    assert.equal(actionRegion({ verb: "emote" } as never), "face");
    assert.equal(actionRegion({ verb: "pose" } as never), "fullBody");
  });
});
