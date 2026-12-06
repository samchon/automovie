import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { SWING_TWIST_RAYS } from "../swing-twist/SWING_TWIST_RAYS";
import { SLOPE } from "./SLOPE";
import { raise } from "./raise";

describe("raise", () => {
  test("keeps a level table", () => {
    assert.deepEqual([...raise(new Float64Array(SWING_TWIST_RAYS).fill(40))], new Array(SWING_TWIST_RAYS).fill(40));
  });

  test("spreads a spike to its neighbours along the slope, never below the floor", () => {
    const table = new Float64Array(SWING_TWIST_RAYS);
    table[0] = 60;
    const raised = raise(table);
    const width: number = 360 / SWING_TWIST_RAYS;
    for (const ray of [0, 1, 2, SWING_TWIST_RAYS - 1]) {
      const apart: number = Math.min(ray, SWING_TWIST_RAYS - ray);
      assert.ok(Math.abs(raised[ray]! - Math.max(0, 60 - SLOPE * apart * width)) <= 1e-12, `ray ${ray}`);
    }
  });

  test("caps the table at half a turn", () => {
    assert.ok(Math.max(...raise(new Float64Array(SWING_TWIST_RAYS).fill(200))) <= 180);
  });
});
