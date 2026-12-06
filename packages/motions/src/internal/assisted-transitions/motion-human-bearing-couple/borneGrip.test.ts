import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { borneGrip } from "./borneGrip";

describe("borneGrip", () => {
  const place = { region: "sternum", offset: { out: 0, up: 0, forward: 0 } } as const;

  test("reads the region a hold grips on the borne", () => {
    assert.equal(borneGrip({ grips: { type: "borne", region: "kneeLeft" }, place }), "kneeLeft");
  });

  test("reads no borne region from no hold, the bearer's or the holder's own", () => {
    assert.equal(borneGrip(null), null);
    assert.equal(borneGrip({ grips: { type: "own", region: "wristRight" }, place }), null);
    assert.equal(borneGrip({ grips: { type: "bearer", role: "second", region: "palmLeft" }, place }), null);
  });
});
