import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { find } from "./find";
import type {
  IAutoMovieLoftSectionSourceBinding,
} from "../../../geometry/loft/IAutoMovieLoftSectionSourceBinding";

const row = (station: number): IAutoMovieLoftSectionSourceBinding => ({
  station,
  value: [station],
  slope: [0],
  curvature: null,
  unavailable: null,
});
const rows: IAutoMovieLoftSectionSourceBinding[] = [0, 2.5, 5, 10, 12].map(row);

describe("find", () => {
  test("finds every bound station by bisection", () => {
    for (const station of [0, 2.5, 5, 10, 12])
      assert.equal(find(rows, station), rows.find((r) => r.station === station), `${station}`);
  });

  test("finds nothing between, before or after the bound stations", () => {
    for (const station of [-1, 1, 7.5, 12.000001]) assert.equal(find(rows, station), null, `${station}`);
    assert.equal(find([], 0), null);
  });
});
