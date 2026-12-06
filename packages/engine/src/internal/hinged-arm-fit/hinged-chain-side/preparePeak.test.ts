import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparePeak } from "./preparePeak";

const circle = (s: number) => ({
  x: Math.cos((s * Math.PI) / 180),
  y: Math.sin((s * Math.PI) / 180),
  z: 0,
});

describe("preparePeak", () => {
  test("wraps the pole swivel into [0, 360)", () => {
    // The side at -90 degrees peaks at 270.
    assert.ok(nclose(preparePeak({ x: 0, y: -1, z: 0 })(circle)!, 270, 1e-12));
  });

  test("reads no pole for a straight limb", () => {
    assert.equal(preparePeak({ x: 1, y: 0, z: 0 })(() => ({ x: 0, y: 0, z: 0 })), null);
  });
});
