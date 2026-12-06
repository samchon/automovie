import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ownsPhysicalSupportCollector } from "./ownsPhysicalSupportCollector";

describe("ownsPhysicalSupportCollector", () => {
  const patches: ReadonlySet<string> = new Set(["left-foot", "right-foot"]);

  test("owns a receipt side on the body's own support patch", () => {
    assert.equal(ownsPhysicalSupportCollector("actor", patches, { body: "actor", bone: "left-foot" } as never), true);
  });

  test("refuses another body, another bone or no side", () => {
    assert.equal(ownsPhysicalSupportCollector("actor", patches, { body: "prop", bone: "left-foot" } as never), false);
    assert.equal(ownsPhysicalSupportCollector("actor", patches, { body: "actor", bone: "hand" } as never), false);
    assert.equal(ownsPhysicalSupportCollector("actor", patches, undefined), false);
  });
});
