import assert from "node:assert/strict";
import { test } from "vitest";

import { declareShipSails } from "./declareShipSails";
import { SCENIC_SHIP_BUILD } from "./SCENIC_SHIP_BUILD";
import { SCENIC_SHIP_COLORS } from "./SCENIC_SHIP_COLORS";

test("each mast starts at the full yard length and tapers one tier at a time", (): void => {
  const { sites, drawings } = declareShipSails({
    masts: [{ at: -1, height: 12, yards: 8 }, { at: 1, height: 8, yards: 2 }],
  }, { ...SCENIC_SHIP_COLORS, hull: "#664422" }, SCENIC_SHIP_BUILD);
  const { span, taper } = SCENIC_SHIP_BUILD.sails;
  const heads = sites!.filter(({ id }) => id.startsWith("head-"));
  assert.equal(heads.length, 10);
  assert.equal(drawings!().length, 10);
  for (const [index, head] of heads.entries()) {
    const tier = index % 8;
    assert.equal(head.id, `head-${index < 8 ? 0 : 1}-${tier}`);
    const factor = Array.from({ length: tier }, () => 1 - taper)
      .reduce((product, next) => product * next, 1);
    assert.deepEqual(head.width, {
      operator: "*", left: span,
      right: { operator: "*", left: factor, right: { dimension: "yardLength" } },
    });
  }
});
