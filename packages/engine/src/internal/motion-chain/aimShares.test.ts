import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { aimShares } from "./aimShares";
import type { ILink } from "./ILink";
import { prepareLink } from "./prepareLink";

function cone(swing: number): ILink {
  return prepareLink({
    link: `cone-${swing}`,
    rest: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    limit: { type: "cone", swing, twist: { min: -180, max: 180 } },
  });
}

describe("aimShares", () => {
  test("gives each link its reach over the reach left from it to the tip", () => {
    // From the tip: 45/45, 45/(45+45), 90/(90+45+45).
    assert.deepEqual(aimShares([cone(90), cone(45), cone(45)]), [0.5, 0.5, 1]);
  });

  test("gives a link without reach no share and keeps the later shares", () => {
    assert.deepEqual(aimShares([cone(30), cone(0), cone(0)]), [1, 0, 0]);
  });
});
